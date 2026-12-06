import Anthropic from "@anthropic-ai/sdk";
import {
  SECTION_KEYS,
  buildSectionsSchema,
  estimateSectionTokens,
  minSectionWords,
  TOOL_DESCRIPTION,
  TOOL_NAME,
  buildSystemPrompt,
  buildUserPrompt,
} from "./prompt";
import type { SectionKey } from "./prompt";
import { addAnthropicUsage, addCompatUsage, type UsageTotals } from "./usage";
import type {
  Financials,
  GeneratedSections,
  PlanInput,
  ProjectAnalysis,
} from "./types";

export class MissingApiKeyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MissingApiKeyError";
  }
}

export class RateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RateLimitError";
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Groq 429 javobidan "try again in 28.74s" ko'rinishidagi kutish vaqtini ajratadi. */
function parseRetrySeconds(detail: string): number | null {
  const match = detail.match(/try again in ([\d.]+)s/i);
  if (!match) return null;
  const seconds = Number(match[1]);
  return Number.isFinite(seconds) ? seconds : null;
}

export type Provider = "groq" | "deepseek" | "anthropic";

/** OpenAI formatidagi (chat/completions) provayder sozlamalari: Groq va DeepSeek. */
interface CompatProvider {
  label: string;
  url: string;
  apiKey: string;
  model: string;
  /** Groq `max_completion_tokens`, DeepSeek `max_tokens` maydonini kutadi. */
  maxTokensField: "max_completion_tokens" | "max_tokens";
}

const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
const DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-5";
const DEFAULT_DEEPSEEK_MODEL = "deepseek-chat";
/** DeepSeek bitta javobda shundan ko'p token yozmaydi — hujjat partiyalarga bo'linadi. */
const DEFAULT_DEEPSEEK_MAX_OUTPUT = 8000;
/** DeepSeek'dan bitta so'rovda nechta bo'lim so'raladi. */
const DEFAULT_DEEPSEEK_SECTIONS_PER_BATCH = 3;

/** Token hisobidagi noaniqlikni qoplash uchun zaxira. */
const TOKEN_SAFETY_MARGIN = 400;
/** Bitta partiya uchun eng kam ma'noli chiqish hajmi. */
const MIN_BATCH_OUTPUT_TOKENS = 700;
/** 429 javobida shundan uzoq kutish talab qilinsa, foydalanuvchiga xabar beramiz. */
const MAX_RETRY_WAIT_SECONDS = 100;
/** 429 holatida necha marta kutib qayta urinish. */
const MAX_RATE_LIMIT_RETRIES = 6;
/** Format xatosi tasodifiy — partiyani shuncha marta qayta urinamiz. */
const MAX_BATCH_ATTEMPTS = 3;

/**
 * Taxminiy token hisobi. Aniq tokenizator ishlatilmaydi — bizga limitdan oshib
 * ketmaslik uchun ehtiyotkor (biroz oshirilgan) baho kerak.
 * O'lchov amaliy tekshiruvdan olingan: o'zbek matnida bir token ~2,17 belgi,
 * shuning uchun 2,1 bo'luvchisi biroz zaxira qoldiradi.
 */
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 2.1);
}

/**
 * Provayder tanlash: AI_PROVIDER bo'lsa — o'sha, aks holda mavjud kalitga qarab.
 */
export function resolveProvider(): Provider {
  const explicit = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (explicit === "groq" || explicit === "deepseek" || explicit === "anthropic") {
    return explicit;
  }
  if (process.env.GROQ_API_KEY) return "groq";
  if (process.env.DEEPSEEK_API_KEY) return "deepseek";
  return "anthropic";
}

/**
 * Model promptga qaramay markdown yoki hisob ifodasi yuborishi mumkin.
 * Hujjatga (Word/PDF) bunday belgilar ayni holda tushib qolmasligi uchun tozalaymiz.
 */
function sanitize(text: string): string {
  return text
    .split("\n")
    .map((line) =>
      line
        .replace(/^\s{0,3}#{1,6}\s+/, "") // sarlavha belgilari
        .replace(/^\s{0,3}[-*•]\s+/, "") // ro'yxat belgilari
        .replace(/\*\*(.+?)\*\*/g, "$1") // qalin matn
        .replace(/(?<![\w])\*(?!\s)(.+?)(?<!\s)\*(?![\w])/g, "$1") // kursiv
        // "28 * 3 500 000 = 98 000 000" -> "98 000 000"
        .replace(
          /[\d][\d\s  .,]*(?:\s*[*x×/]\s*[\d][\d\s  .,]*)+\s*=\s*/gi,
          ""
        )
        .trimEnd()
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Javobda qaysi bo'limlar yo'q yoki bo'sh ekanini qaytaradi. */
function missingKeys(
  raw: unknown,
  keys: readonly SectionKey[]
): SectionKey[] {
  if (typeof raw !== "object" || raw === null) return [...keys];
  const obj = raw as Record<string, unknown>;
  return keys.filter((key) => {
    const value = obj[key];
    return typeof value !== "string" || value.trim().length === 0;
  });
}

/** Belgilangan eng kam hajmning yarmidan ham qisqa chiqqan bo'limlar. */
function tooShortKeys(
  raw: unknown,
  keys: readonly SectionKey[]
): SectionKey[] {
  if (typeof raw !== "object" || raw === null) return [];
  const obj = raw as Record<string, unknown>;
  return keys.filter((key) => {
    const value = obj[key];
    if (typeof value !== "string") return false;
    const words = value.trim().split(/\s+/).length;
    return words < minSectionWords(key) * 0.5;
  });
}

/** Model javobidan bo'limlarni ajratib olish — ikkala provayder uchun umumiy. */
function pickSections(raw: Record<string, unknown>): GeneratedSections {
  const missing = missingKeys(raw, SECTION_KEYS);
  if (missing.length > 0) {
    // Bo'sh bo'lim bankka boradigan hujjatda bo'shliq qoldiradi —
    // yarim hujjatni saqlagandan ko'ra xato qaytargan ma'qul.
    throw new Error(
      `AI javobida quyidagi bo'limlar kelmadi: ${missing.join(", ")}`
    );
  }
  const sections = {} as GeneratedSections;
  for (const key of SECTION_KEYS) {
    sections[key] = sanitize(raw[key] as string);
  }
  return sections;
}

/**
 * Groq "tool_use_failed" xatosida modelning asl chiqishini `failed_generation`
 * maydonida qaytaradi. gpt-oss uni ba'zan {"name":..,"arguments":{..}} qobig'iga
 * o'raydi — shunda bo'limlar matni aslida joyida bo'ladi, faqat qobiqni ochish kerak.
 */
function salvageFailedGeneration(
  errorBody: string
): Record<string, unknown> | null {
  let failed: unknown;
  try {
    failed = JSON.parse(errorBody)?.error?.failed_generation;
  } catch {
    return null;
  }
  if (typeof failed !== "string") return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(failed);
  } catch {
    return null; // uzilib qolgan — tiklab bo'lmaydi
  }
  if (typeof parsed !== "object" || parsed === null) return null;

  const obj = parsed as Record<string, unknown>;
  const args = obj.arguments;
  if (typeof args === "object" && args !== null) {
    return args as Record<string, unknown>;
  }
  if (typeof args === "string") {
    try {
      const inner = JSON.parse(args);
      if (typeof inner === "object" && inner !== null) {
        return inner as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  // Qobiqsiz, to'g'ridan-to'g'ri bo'limlar obyekti bo'lishi ham mumkin
  return "name" in obj ? null : obj;
}

/**
 * Bo'limlarni TPM byudjetiga sig'adigan partiyalarga bo'ladi.
 * Groq limitni "prompt + so'ralgan chiqish" yig'indisi bo'yicha hisoblaydi,
 * shuning uchun bitta so'rovda butun hujjatni so'rash ko'pincha sig'maydi.
 */
function planBatches(
  promptTokens: number,
  tpmBudget: number
): SectionKey[][] {
  const budgetForOutput =
    tpmBudget - promptTokens - TOKEN_SAFETY_MARGIN;

  if (budgetForOutput < MIN_BATCH_OUTPUT_TOKENS) {
    throw new RateLimitError(
      `AI xizmatining daqiqalik token limiti (${tpmBudget}) yetarli emas: ` +
        `so'rovning o'zi taxminan ${promptTokens} token. GROQ_TPM_BUDGET qiymatini ` +
        "oshiring (pullik tarifda) yoki Claude provayderiga o'ting."
    );
  }

  const batches: SectionKey[][] = [];
  let current: SectionKey[] = [];
  let currentTokens = 0;

  for (const key of SECTION_KEYS) {
    const cost = estimateSectionTokens(key);
    if (current.length > 0 && currentTokens + cost > budgetForOutput) {
      batches.push(current);
      current = [];
      currentTokens = 0;
    }
    current.push(key);
    currentTokens += cost;
  }
  if (current.length > 0) batches.push(current);
  return batches;
}

async function requestCompatBatch(
  provider: CompatProvider,
  systemPrompt: string,
  userPrompt: string,
  keys: SectionKey[],
  maxTokens: number,
  usage?: UsageTotals
): Promise<Record<string, unknown>> {
  const { label, apiKey, model } = provider;
  const payload = JSON.stringify({
    model,
    [provider.maxTokensField]: maxTokens,
    temperature: 0.5,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    tools: [
      {
        type: "function",
        function: {
          name: TOOL_NAME,
          description: TOOL_DESCRIPTION,
          parameters: buildSectionsSchema(keys),
        },
      },
    ],
    tool_choice: { type: "function", function: { name: TOOL_NAME } },
  });

  console.log(
    `[${label}] -> ${keys.length} bo'lim (${keys.join(", ")}), ` +
      `prompt ~${estimateTokens(systemPrompt) + estimateTokens(userPrompt)}, ` +
      `max_completion ${maxTokens}`
  );

  const send = () =>
    fetch(provider.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: payload,
    });

  // Model vaqti-vaqti bilan tool argumentlarini noto'g'ri formatda qaytaradi —
  // bu tasodifiy xato, shuning uchun partiyani bir necha marta urinib ko'ramiz.
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= MAX_BATCH_ATTEMPTS; attempt++) {
    // Daqiqalik limitga urilsak, Groq aytgan aniq vaqt qadar kutamiz.
    let response = await send();
    for (let retry = 0; retry < MAX_RATE_LIMIT_RETRIES; retry++) {
      if (response.status !== 429) break;
      const detail = await response.text();
      const wait = parseRetrySeconds(detail);
      if (wait === null || wait > MAX_RETRY_WAIT_SECONDS) break;
      console.log(`[${label}] limit — ${wait}s kutilmoqda...`);
      await sleep((wait + 1) * 1000);
      response = await send();
    }

    if (response.status === 429) {
      throw new RateLimitError(
        "AI xizmatining daqiqalik limiti tugadi. Bir daqiqa kutib, qaytadan urinib ko'ring."
      );
    }

    if (!response.ok) {
      const detail = await response.text();
      // gpt-oss ba'zan tool argumentlarini {"name":..,"arguments":{..}} qobig'iga
      // o'rab yuboradi va Groq uni o'qiy olmaydi. Javob joyida bo'lsa qutqaramiz.
      if (detail.includes("tool_use_failed")) {
        const salvaged = salvageFailedGeneration(detail);
        // Qutqarilgan javob to'liq bo'lsagina qabul qilamiz: model ko'pincha
        // bo'limlarning faqat bir qismini yozib, shu sababli rad etilgan bo'ladi.
        const missing = salvaged ? missingKeys(salvaged, keys) : keys;
        if (salvaged && missing.length === 0) {
          console.log(`[${label}] tool_use_failed — javob qobiqdan qutqarildi`);
          return salvaged;
        }
        lastError = new Error(
          salvaged
            ? `javob to'liq emas (yetishmaydi: ${missing.join(", ")})`
            : "javob noto'g'ri formatda"
        );
        console.log(
          `[${label}] urinish ${attempt}/${MAX_BATCH_ATTEMPTS}: ${lastError.message}`
        );
        continue;
      }
      throw new Error(
        `${label} API xatosi (${response.status}): ${detail.slice(0, 300)}`
      );
    }

    const json = await response.json();
    const choice = json?.choices?.[0];
    // Har bir javob pullik — format xatosi bilan qayta urinilganlari ham.
    addCompatUsage(usage, json?.usage, typeof json?.model === "string" ? json.model : undefined);

    if (json?.usage) {
      console.log(
        `[${label}] bo'limlar: ${keys.length}, prompt: ${json.usage.prompt_tokens}, ` +
          `chiqish: ${json.usage.completion_tokens}/${maxTokens}, ` +
          `yakun: ${choice?.finish_reason}`
      );
    }

    if (choice?.finish_reason === "length") {
      lastError = new Error("AI javobi chiqish chegarasida uzilib qoldi");
      continue;
    }

    const call = choice?.message?.tool_calls?.[0];
    if (!call?.function?.arguments) {
      lastError = new Error(`${label} javobida tool chaqiruvi topilmadi`);
      continue;
    }

    try {
      const parsed = JSON.parse(call.function.arguments);
      const missing = missingKeys(parsed, keys);
      if (missing.length > 0) {
        lastError = new Error(
          `javobda bo'limlar yetishmaydi: ${missing.join(", ")}`
        );
        console.log(
          `[${label}] urinish ${attempt}/${MAX_BATCH_ATTEMPTS}: ${lastError.message}`
        );
        continue;
      }
      // Juda qisqa bo'lim hujjatni bo'shatib qo'yadi. Oxirgi urinishdan oldin
      // qayta yozdirishga harakat qilamiz, oxirgisida esa borini qabul qilamiz.
      const tooShort = tooShortKeys(parsed, keys);
      if (tooShort.length > 0 && attempt < MAX_BATCH_ATTEMPTS) {
        lastError = new Error(`bo'limlar juda qisqa: ${tooShort.join(", ")}`);
        console.log(
          `[${label}] urinish ${attempt}/${MAX_BATCH_ATTEMPTS}: ${lastError.message}`
        );
        continue;
      }
      return parsed;
    } catch {
      lastError = new Error(`${label} qaytargan JSON o'qib bo'lmadi`);
    }
  }

  throw new Error(
    `AI javobi ${MAX_BATCH_ATTEMPTS} urinishda ham to'g'ri kelmadi` +
      (lastError ? `: ${lastError.message}` : "")
  );
}

async function generateWithGroq(
  input: PlanInput,
  financials: Financials,
  analysis?: ProjectAnalysis,
  usage?: UsageTotals
): Promise<GeneratedSections> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new MissingApiKeyError(
      "GROQ_API_KEY sozlanmagan. Loyiha papkasidagi .env.local fayliga kalitni qo'shing va serverni qayta ishga tushiring."
    );
  }
  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
  const tpmBudget = Number(process.env.GROQ_TPM_BUDGET) || 8000;

  const systemPrompt = buildSystemPrompt(input.language);
  // Partiyalarni rejalashtirish uchun to'liq promptning hajmini o'lchaymiz:
  // har bir partiya promptining uzunligi shunga yaqin bo'ladi.
  const fullPromptTokens =
    estimateTokens(systemPrompt) +
    estimateTokens(buildUserPrompt(input, financials, analysis));

  const batches = planBatches(fullPromptTokens, tpmBudget);
  const merged: Record<string, unknown> = {};

  for (const keys of batches) {
    const userPrompt = buildUserPrompt(input, financials, analysis, keys);
    const promptTokens =
      estimateTokens(systemPrompt) + estimateTokens(userPrompt);
    // Chiqishni bo'lim bahosi bilan cheklamaymiz — baho faqat partiyalarga
    // bo'lish uchun. Model bahodan ko'proq yozsa, javob uzilib qolmasligi uchun
    // byudjetda qolgan hamma joyni beramiz.
    const maxTokens = Math.max(
      tpmBudget - promptTokens - TOKEN_SAFETY_MARGIN,
      MIN_BATCH_OUTPUT_TOKENS
    );

    const part = await requestCompatBatch(
      {
        label: "groq",
        url: "https://api.groq.com/openai/v1/chat/completions",
        apiKey,
        model,
        maxTokensField: "max_completion_tokens",
      },
      systemPrompt,
      userPrompt,
      keys,
      maxTokens,
      usage
    );
    Object.assign(merged, part);

  }

  return pickSections(merged);
}

async function generateWithDeepSeek(
  input: PlanInput,
  financials: Financials,
  analysis?: ProjectAnalysis,
  usage?: UsageTotals
): Promise<GeneratedSections> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new MissingApiKeyError(
      "DEEPSEEK_API_KEY sozlanmagan. Loyiha papkasidagi .env.local fayliga kalitni qo'shing va serverni qayta ishga tushiring."
    );
  }
  const provider: CompatProvider = {
    label: "deepseek",
    url: "https://api.deepseek.com/chat/completions",
    apiKey,
    model: process.env.DEEPSEEK_MODEL?.trim() || DEFAULT_DEEPSEEK_MODEL,
    maxTokensField: "max_tokens",
  };
  const maxOutput =
    Number(process.env.DEEPSEEK_MAX_OUTPUT) || DEFAULT_DEEPSEEK_MAX_OUTPUT;

  // DeepSeek ko'p bo'limni bitta javobda so'rasak, bir qismini yozib qolganini
  // tashlab ketadi (amalda 12 tadan 6-8 tasi chiqdi). Shuning uchun bo'limlarni
  // kichik guruhlarga bo'lamiz — har biri to'liq yoziladi va parallel ketadi.
  const perBatch = Math.max(
    Number(process.env.DEEPSEEK_SECTIONS_PER_BATCH) ||
      DEFAULT_DEEPSEEK_SECTIONS_PER_BATCH,
    1
  );
  const batches: SectionKey[][] = [];
  for (let i = 0; i < SECTION_KEYS.length; i += perBatch) {
    batches.push(SECTION_KEYS.slice(i, i + perBatch));
  }
  const systemPrompt = buildSystemPrompt(input.language);

  // Partiyalar bir-biriga bog'liq emas — parallel yuboramiz, tezroq tugaydi.
  const parts = await Promise.all(
    batches.map((keys) =>
      requestCompatBatch(
        provider,
        systemPrompt,
        buildUserPrompt(input, financials, analysis, keys),
        keys,
        maxOutput,
        usage
      )
    )
  );
  return pickSections(Object.assign({}, ...parts));
}

async function generateWithAnthropic(
  input: PlanInput,
  financials: Financials,
  analysis?: ProjectAnalysis,
  usage?: UsageTotals
): Promise<GeneratedSections> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new MissingApiKeyError(
      "ANTHROPIC_API_KEY sozlanmagan. Loyiha papkasidagi .env.local fayliga kalitni qo'shing va serverni qayta ishga tushiring."
    );
  }
  const model = process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_ANTHROPIC_MODEL;
  const client = new Anthropic({ apiKey });

  const response = await client.messages.create({
    model,
    max_tokens: 32000,
    system: buildSystemPrompt(input.language),
    tools: [
      {
        name: TOOL_NAME,
        description: TOOL_DESCRIPTION,
        input_schema: buildSectionsSchema(),
      },
    ],
    tool_choice: { type: "tool", name: TOOL_NAME },
    messages: [
      { role: "user", content: buildUserPrompt(input, financials, analysis) },
    ],
  });

  addAnthropicUsage(usage, response.usage, response.model);
  const toolUse = response.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Claude javobida kutilgan struktura topilmadi");
  }
  return pickSections(toolUse.input as Record<string, unknown>);
}

/** Sozlangan model nomi (hisobot uchun; haqiqiy nom API javobidan olinadi). */
export function configuredModel(provider: Provider = resolveProvider()): string {
  switch (provider) {
    case "groq":
      return process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
    case "deepseek":
      return process.env.DEEPSEEK_MODEL?.trim() || DEFAULT_DEEPSEEK_MODEL;
    default:
      return process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_ANTHROPIC_MODEL;
  }
}

/** `usage` berilsa, barcha AI so'rovlarining token sarfi unga qo'shib boriladi. */
export async function generateSections(
  input: PlanInput,
  financials: Financials,
  analysis?: ProjectAnalysis,
  usage?: UsageTotals
): Promise<GeneratedSections> {
  switch (resolveProvider()) {
    case "groq":
      return generateWithGroq(input, financials, analysis, usage);
    case "deepseek":
      return generateWithDeepSeek(input, financials, analysis, usage);
    default:
      return generateWithAnthropic(input, financials, analysis, usage);
  }
}

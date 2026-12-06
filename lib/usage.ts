import { buildDocxBuffer } from "./docx-builder";
import { fileBaseName } from "./document";
import type { StoredPlan } from "./types";

// AI token sarfi va narxini hisoblash hamda Telegram'ga hisobot yuborish.

export interface UsageTotals {
  provider: string;
  /** API javobidagi haqiqiy model nomi (masalan "deepseek-chat" so'ralsa, "deepseek-flash" keladi). */
  model: string;
  requests: number;
  inputTokens: number;
  /** Keshdan olingan kirish tokenlari (arzonroq). */
  cacheHitTokens: number;
  outputTokens: number;
}

export function emptyUsage(provider: string, model: string): UsageTotals {
  return {
    provider,
    model,
    requests: 0,
    inputTokens: 0,
    cacheHitTokens: 0,
    outputTokens: 0,
  };
}

/** OpenAI formatidagi `usage` (Groq, DeepSeek). Xato urinishlar ham pullik — ular ham qo'shiladi. */
export function addCompatUsage(
  totals: UsageTotals | undefined,
  usage: Record<string, unknown> | undefined,
  model?: string
): void {
  if (!totals || !usage) return;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  totals.requests += 1;
  totals.inputTokens += num(usage.prompt_tokens);
  totals.outputTokens += num(usage.completion_tokens);
  totals.cacheHitTokens += num(usage.prompt_cache_hit_tokens);
  if (model) totals.model = model;
}

/** Anthropic `usage`. */
export function addAnthropicUsage(
  totals: UsageTotals | undefined,
  usage: { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number | null } | undefined,
  model?: string
): void {
  if (!totals || !usage) return;
  const cacheRead = usage.cache_read_input_tokens ?? 0;
  totals.requests += 1;
  totals.inputTokens += (usage.input_tokens ?? 0) + cacheRead;
  totals.cacheHitTokens += cacheRead;
  totals.outputTokens += usage.output_tokens ?? 0;
  if (model) totals.model = model;
}

/**
 * Narxlar, USD / 1M token, "peak" (qimmatroq) soatlar uchun.
 * Manba: api-docs.deepseek.com/quick_start/pricing (2026-12-05 holatiga).
 * DeepSeek'da off-peak narx — peak narxning yarmi.
 */
const PRICES: Record<string, { hit: number; miss: number; out: number; offPeakHalf?: boolean }> = {
  "deepseek-flash": { hit: 0.006, miss: 0.3, out: 1.2, offPeakHalf: true },
  "deepseek-v4-pro": { hit: 0.044, miss: 1.32, out: 3.96, offPeakHalf: true },
};

/** DeepSeek peak soatlari: dushanba–juma, 01:00–04:00 va 06:00–10:00 UTC. */
function isDeepSeekPeak(date: Date): boolean {
  const day = date.getUTCDay();
  if (day === 0 || day === 6) return false;
  const h = date.getUTCHours();
  return (h >= 1 && h < 4) || (h >= 6 && h < 10);
}

export interface CostEstimate {
  usd: number;
  peak: boolean;
}

/** Narx noma'lum model uchun null. Xitoy bayramlaridagi chegirma hisobga olinmaydi. */
export function estimateCost(u: UsageTotals, at = new Date()): CostEstimate | null {
  const price = PRICES[u.model];
  if (!price) return null;
  const peak = price.offPeakHalf ? isDeepSeekPeak(at) : true;
  const factor = peak ? 1 : 0.5;
  const miss = Math.max(u.inputTokens - u.cacheHitTokens, 0);
  const usd =
    ((u.cacheHitTokens * price.hit + miss * price.miss + u.outputTokens * price.out) / 1_000_000) *
    factor;
  return { usd, peak };
}

const fmt = (n: number) => n.toLocaleString("ru-RU").replace(/ /g, " ");

export interface GenerationReport {
  ok: boolean;
  projectName: string;
  companyName: string;
  language: string;
  /** Saqlangan hujjat — bo'lsa, Word fayl sifatida yuboriladi. */
  plan?: StoredPlan;
  words?: number;
  seconds: number;
  usage: UsageTotals;
  error?: string;
}

/** Telegram fayl izohi (caption) chegarasi. */
const CAPTION_LIMIT = 1024;

const clip = (text: string | undefined, max = 90) => {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1) + "…" : t;
};

const money = (v: number) => `${fmt(Math.round(v))} so'm`;

/** Hujjat yaratilgan vaqt, Toshkent vaqti bilan. */
export function tashkentTime(date: Date): string {
  return date.toLocaleString("ru-RU", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const APPLICANT_LABEL: Record<string, string> = {
  company: "tashkilot",
  entrepreneur: "yakka tartibdagi tadbirkor",
  individual: "jismoniy shaxs",
};

function applicantLines(plan: StoredPlan): string[] {
  const i = plan.input;
  const isCompany = !i.applicantType || i.applicantType === "company";
  const row = (label: string, value: string | undefined, max?: number) =>
    value && String(value).trim() ? `${label}: ${clip(String(value), max)}` : "";
  return [
    `👤 ${clip(i.companyName, 120)}`,
    row("Turi", APPLICANT_LABEL[i.applicantType ?? "company"]),
    row("Shakli", isCompany ? i.legalForm : ""),
    row("STIR", i.stir),
    row("Rahbar", i.director),
    row("Ta'sischilar", i.founders),
    row("Ro'yxatdan o'tgan", i.registration),
    i.charterCapital ? `Ustav fondi: ${money(i.charterCapital)}` : "",
    row("Hudud", i.region),
    row("Soha", i.industry),
    row("Faoliyat boshlagan yil", i.foundedYear),
    row("Hozirgi xodimlar", i.employeesNow),
    row("Bank rekvizitlari", i.bankDetails),
  ].filter(Boolean);
}

function projectLines(plan: StoredPlan): string[] {
  const { input: i, financials: f } = plan;
  const n2 = (v: number | null, suffix = "") =>
    v === null ? "—" : `${v.toFixed(2).replace(".", ",")}${suffix}`;
  return [
    `📊 Loyiha: ${clip(i.projectName, 120)}`,
    `Mahsulot: ${clip(i.productName, 80)}`,
    `Investitsiya: ${money(f.totalInvestment)}`,
    `O'z mablag'i: ${money(f.ownFunds)} · Kredit: ${money(f.loanAmount)}`,
    f.loanAmount > 0
      ? `Kredit shartlari: ${i.interestRate}%, ${i.loanTermMonths} oy, imtiyoz ${i.gracePeriodMonths} oy`
      : "",
    `Yangi ish o'rinlari: ${f.jobsCreated}`,
    `NPV: ${money(f.npv)} · IRR: ${n2(f.irr, "%")} · min DSCR: ${n2(f.minDscr)}`,
  ].filter(Boolean);
}

function usageLines(r: GenerationReport): string[] {
  const u = r.usage;
  const cost = estimateCost(u);
  return [
    `🤖 ${u.model} · ${u.requests} so'rov · ${Math.round(r.seconds)} s`,
    `Tokenlar: kirish ${fmt(u.inputTokens)}${u.cacheHitTokens ? ` (kesh ${fmt(u.cacheHitTokens)})` : ""}, chiqish ${fmt(u.outputTokens)}, jami ${fmt(u.inputTokens + u.outputTokens)}`,
    cost
      ? `💰 ${(cost.usd * 100).toFixed(2).replace(".", ",")} sent ($${cost.usd.toFixed(4)})${cost.peak ? "" : ", chegirmali soat"}`
      : "💰 Narx jadvali yo'q",
  ];
}

function buildCaption(r: GenerationReport, plan: StoredPlan): string {
  const site = (process.env.SITE_URL || "").replace(/\/+$/, "");
  const head = [
    `📄 Yangi hujjat · ${tashkentTime(new Date(plan.createdAt))}`,
    `Til: ${plan.input.language === "ru" ? "rus" : "o'zbek"}${r.words ? ` · ${fmt(r.words)} so'z` : ""}`,
  ];
  const tail = [...usageLines(r), ...(site ? [`${site}/plan/${plan.id}`] : [])];
  const body = [...applicantLines(plan), "", ...projectLines(plan)];
  // Izoh 1024 belgidan oshmasligi kerak: sig'masa, oxirgi qatorlar qisqartiriladi,
  // vaqt, tokenlar va narx doim qoladi.
  const compose = (lines: string[]) => [...head, "", ...lines, "", ...tail].join("\n");
  let lines = body;
  while (compose(lines).length > CAPTION_LIMIT && lines.length > 1) {
    lines = lines.slice(0, -1);
  }
  const text = compose(lines);
  return text.length > CAPTION_LIMIT ? text.slice(0, CAPTION_LIMIT - 1) + "…" : text;
}

function buildFailureText(r: GenerationReport): string {
  return [
    `⚠️ Hujjat yaratilmadi · ${tashkentTime(new Date())}`,
    "",
    `Loyiha: ${r.projectName}`,
    `Tashabbuskor: ${r.companyName}`,
    `Til: ${r.language === "ru" ? "rus" : "o'zbek"}`,
    "",
    ...usageLines(r),
    ...(r.error ? ["", `Xato: ${clip(r.error, 300)}`] : []),
  ].join("\n");
}

function telegramTargets(): { token: string; chatIds: string[] } | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatIds = (process.env.TELEGRAM_CHAT_ID || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return token && chatIds.length > 0 ? { token, chatIds } : null;
}

async function telegramCall(token: string, method: string, body: FormData | string): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: typeof body === "string" ? { "Content-Type": "application/json" } : undefined,
      body,
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      console.error(`Telegram ${method} xatosi:`, res.status, (await res.text()).slice(0, 300));
      return false;
    }
    return true;
  } catch (error) {
    console.error(`Telegram ${method} yuborilmadi:`, error);
    return false;
  }
}

/**
 * Telegram'ga hisobot: muvaffaqiyatli bo'lsa — Word hujjat, izohida tashabbuskor,
 * loyiha, tokenlar va narx; xato bo'lsa — matnli xabar. Sozlanmagan bo'lsa yoki
 * yuborishda xato bo'lsa — jim o'tadi (hujjat yaratishga ta'sir qilmaydi).
 */
export async function sendGenerationReport(r: GenerationReport): Promise<void> {
  const target = telegramTargets();
  if (!target) return;
  const { token, chatIds } = target;

  if (!r.ok || !r.plan) {
    const text = buildFailureText(r);
    await Promise.all(
      chatIds.map((chatId) =>
        telegramCall(token, "sendMessage", JSON.stringify({ chat_id: chatId, text }))
      )
    );
    return;
  }

  const plan = r.plan;
  const caption = buildCaption(r, plan);
  let file: Buffer | null = null;
  try {
    file = await buildDocxBuffer(plan);
  } catch (error) {
    console.error("Telegram uchun Word fayl tayyorlanmadi:", error);
  }

  await Promise.all(
    chatIds.map(async (chatId) => {
      if (file) {
        const form = new FormData();
        form.append("chat_id", chatId);
        form.append("caption", caption);
        form.append(
          "document",
          new Blob([new Uint8Array(file)], {
            type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          }),
          `${fileBaseName(plan)}.docx`
        );
        if (await telegramCall(token, "sendDocument", form)) return;
      }
      // Fayl yuborilmasa ham ma'lumot yo'qolmasin.
      await telegramCall(token, "sendMessage", JSON.stringify({ chat_id: chatId, text: caption }));
    })
  );
}

/** Foydalanuvchi taklifi yoki muammo haqidagi xabarini Telegram'ga yuboradi. */
export async function sendFeedback(text: string): Promise<boolean> {
  const target = telegramTargets();
  if (!target) return false;
  const results = await Promise.all(
    target.chatIds.map((chatId) =>
      telegramCall(target.token, "sendMessage", JSON.stringify({ chat_id: chatId, text }))
    )
  );
  return results.some(Boolean);
}


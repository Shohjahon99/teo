/**
 * orginfo.uz dan STIR bo'yicha tashkilot ma'lumotlarini olish.
 *
 * Rasmiy API yo'q — ochiq tashkilot sahifasi o'qiladi (robots.txt ruxsat
 * beradi). Sayt tuzilishi o'zgarsa, ayrim maydonlar bo'sh qaytadi; shuning
 * uchun natija faqat taklif: foydalanuvchi formada tekshirib tasdiqlaydi.
 */

const BASE = "https://orginfo.uz";
const USER_AGENT = "Mozilla/5.0 (compatible; TEO-Generator/1.0)";
const TIMEOUT_MS = 10_000;

export interface CompanyLookup {
  stir: string;
  companyName: string;
  legalForm: string;
  industry: string;
  region: string;
  foundedYear: string;
  registration: string;
  charterCapital: number;
  director: string;
  founders: string;
  /** "Faol", "Tugatilgan" va h.k. */
  status: string;
  active: boolean;
  /** orginfo ma'lumoti qaysi sana uchun aktual. */
  dataDate: string;
  sourceUrl: string;
}

export class LookupError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

async function get(url: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "uz" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    throw new LookupError("orginfo.uz javob bermadi. Keyinroq urinib ko'ring.", 504);
  }
  if (response.status === 429 || response.status === 403) {
    throw new LookupError(
      "orginfo.uz so'rovni chekladi. Bir ozdan keyin urinib ko'ring yoki qo'lda kiriting.",
      429
    );
  }
  if (!response.ok) {
    throw new LookupError(`orginfo.uz xatosi (${response.status}).`, 502);
  }
  return response.text();
}

function decode(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&#x60;|&#96;/g, "`")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    // Reyestrda "mas`uliyati", "O`G`LI" kabi yoziladi — oddiy apostrofga keltiramiz.
    .replace(/[`‘’ʻʼ]/g, "'");
}

const CYR_TO_LAT: Record<string, string> = {
  а: "a", е: "e", о: "o", с: "c", р: "p", х: "x", у: "y",
  А: "A", Е: "E", О: "O", С: "C", Р: "P", Х: "X",
};

/**
 * Lotin so'z ichiga adashib tushgan kirill harflarni (masalan "vа" dagi "а")
 * lotinga almashtiradi. To'liq kirill so'zlarga tegmaydi.
 */
function fixMixedScript(text: string): string {
  return text.replace(/[\p{L}`'’]+/gu, (word) =>
    /[a-z]/i.test(word) && /[а-яё]/i.test(word)
      ? word.replace(/[аеосрхуАЕОСРХ]/g, (ch) => CYR_TO_LAT[ch] ?? ch)
      : word
  );
}

/** Teglarni olib tashlab, bo'sh joylarni yig'adi. */
function textOf(html: string): string {
  return fixMixedScript(decode(html.replace(/<[^>]+>/g, " ")))
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** "<span>Yorliq</span></div><div class="col-6">QIYMAT</div>" qatoridan qiymat. */
function rowValue(html: string, label: string): string {
  const re = new RegExp(
    `<span>\\s*${escapeRegex(label)}\\s*</span>\\s*</div>\\s*<div class="col-6">([\\s\\S]*?)</div>\\s*</div>`
  );
  const match = html.match(re);
  return match ? textOf(match[1]) : "";
}

/** aria-label bo'yicha <section> ichini qaytaradi. */
function sectionHtml(html: string, ariaLabel: string): string {
  const start = html.indexOf(`aria-label="${ariaLabel}"`);
  if (start < 0) return "";
  const end = html.indexOf("</section>", start);
  return end < 0 ? "" : html.slice(start, end);
}

/** "123 - Matn" → "Matn" */
function stripCode(value: string): string {
  return value.replace(/^\d+\s*-\s*/, "").trim();
}

function legalFormFrom(thsht: string, name: string): string {
  const s = `${thsht} ${name}`.toLowerCase();
  if (/mas.uliyati cheklangan|mchj|ооо/.test(s)) return "MChJ";
  if (/aksiyadorlik|aktsiyadorlik|акционер/.test(s)) return "AJ";
  if (/yakka|якка|индивидуал/.test(s)) return "Yakka tartibdagi tadbirkor";
  if (/oilaviy|оилавий|семейн/.test(s)) return "Oilaviy korxona";
  if (/fermer|фермер/.test(s)) return "Fermer xo'jaligi";
  if (/dehqon|деҳқон|дехкан/.test(s)) return "Dehqon xo'jaligi";
  return "";
}

/** "312 867 219 495,20 UZS" → 312867219495.2 (faqat so'mda). */
function parseCapital(value: string): number {
  if (!/UZS|so.m/i.test(value)) return 0;
  const digits = value.replace(/[^\d,.]/g, "").replace(/\s/g, "").replace(",", ".");
  const n = Number(digits);
  return Number.isFinite(n) ? n : 0;
}

interface JsonLdOrg {
  name?: string;
  taxID?: string;
  foundingDate?: string;
  identifier?: { propertyID?: string; value?: string }[];
  address?: { addressLocality?: string; streetAddress?: string };
}

function jsonLdOrganization(html: string): JsonLdOrg | null {
  const scripts = html.matchAll(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
  );
  for (const [, body] of scripts) {
    try {
      const data = JSON.parse(body);
      const list = Array.isArray(data) ? data : [data];
      for (const item of list) {
        const org = item?.mainEntity ?? (item?.["@type"] === "Organization" ? item : null);
        if (org?.taxID) return org as JsonLdOrg;
      }
    } catch {
      // keyingi skriptni ko'ramiz
    }
  }
  return null;
}

export function parseOrganizationPage(
  html: string,
  stir: string,
  sourceUrl: string
): CompanyLookup {
  const ld = jsonLdOrganization(html);
  const foundTin =
    ld?.taxID ?? html.match(/id="organizationTinValue"[^>]*>(\d{9})</)?.[1] ?? "";
  if (foundTin !== stir) {
    throw new LookupError("Bu STIR bo'yicha tashkilot topilmadi.", 404);
  }

  const name = ld?.name
    ? decode(ld.name)
    : rowValue(html, "Tashkilotni rasmiy nomi");
  const registrationDate = rowValue(html, "Ro'yxatdan o'tgan sana");
  const organ = rowValue(html, "Ro'yxatdan o'tkazuvchi organ");
  const regNumber =
    ld?.identifier?.find((i) => i.propertyID === "Registration number")?.value ?? "";
  const status = rowValue(html, "Faollik holati");
  const thsht = stripCode(rowValue(html, "THSHT"));
  const ifut = stripCode(rowValue(html, "IFUT"));

  const management = sectionHtml(html, "Boshqaruv ma'lumotlari");
  const directorMatch = management.match(
    /<span>\s*Rahbar\s*<\/span>[\s\S]*?<a [^>]*>\s*<span>([^<]+)<\/span>/
  );

  const foundersHtml = sectionHtml(html, "Ta'sischilar");
  const founders = [
    ...foundersHtml.matchAll(
      /<a [^>]*>\s*<span>([^<]+)<\/span>[\s\S]*?<div class="col-6">\s*([\s\S]*?)<\/div>/g
    ),
  ]
    .map(([, who, share]) => {
      const pct = textOf(share).replace(/\.00\s*%/, "%").replace(/\s+%/, "%");
      return pct ? `${decode(who).trim()} (${pct})` : decode(who).trim();
    })
    .join("; ");

  const dataDate =
    html.match(/ma'lumot\s+(\d{2}\.\d{2}\.\d{4})\s+kun uchun aktual/)?.[1] ?? "";

  return {
    stir,
    companyName: fixMixedScript(name),
    legalForm: legalFormFrom(thsht, name),
    industry: ifut,
    region: ld?.address?.addressLocality
      ? fixMixedScript(decode(ld.address.addressLocality))
      : "",
    foundedYear: ld?.foundingDate?.slice(0, 4) ?? registrationDate.slice(-4),
    registration: [
      registrationDate,
      regNumber ? `№ ${regNumber}` : "",
      organ,
    ]
      .filter(Boolean)
      .join(", "),
    charterCapital: parseCapital(rowValue(html, "Ustav fondi")),
    director: directorMatch ? decode(directorMatch[1]).trim() : "",
    founders,
    status,
    // "Hozirda mavjud", "Faol" — ishlayapti; "Tugatilgan", "Faoliyati to'xtatilgan" — yo'q.
    active: status !== "" && !/tugat|to.xtat|likvid|bankrot|ликвид/i.test(status),
    dataDate,
    sourceUrl,
  };
}

// Bir xil STIR uchun saytga qayta-qayta murojaat qilmaslik (server xotirasida, 24 soat).
const cache = new Map<string, { at: number; value: CompanyLookup }>();
const CACHE_MS = 24 * 60 * 60 * 1000;

export async function lookupCompany(stir: string): Promise<CompanyLookup> {
  if (!/^\d{9}$/.test(stir)) {
    throw new LookupError("STIR 9 ta raqamdan iborat bo'lishi kerak.", 400);
  }
  const hit = cache.get(stir);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;

  const search = await get(
    `${BASE}/uz/search/organizations/?q=${encodeURIComponent(stir)}`
  );
  const links = [
    ...new Set(
      [...search.matchAll(/href="(\/uz\/organization\/[a-z0-9]+\/)"/g)].map(
        (m) => m[1]
      )
    ),
  ];
  if (links.length === 0) {
    throw new LookupError("Bu STIR bo'yicha tashkilot topilmadi.", 404);
  }

  // Qidiruv bir nechta natija qaytarishi mumkin — STIR mos kelganini olamiz.
  for (const path of links.slice(0, 3)) {
    const url = `${BASE}${path}`;
    const html = await get(url);
    try {
      const value = parseOrganizationPage(html, stir, url);
      if (cache.size > 500) cache.clear();
      cache.set(stir, { at: Date.now(), value });
      return value;
    } catch (error) {
      if (!(error instanceof LookupError) || error.status !== 404) throw error;
    }
  }
  throw new LookupError("Bu STIR bo'yicha tashkilot topilmadi.", 404);
}

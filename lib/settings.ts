import { readRecord, writeRecord } from "./db";
import { DOC_PRICE, EXPERT_PRICE } from "./site";

/** Narx sozlamalari, so'm. `old` — ustidan chizilgan narx, 0 bo'lsa ko'rsatilmaydi. */
export interface Prices {
  doc: number;
  docOld: number;
  expert: number;
  expertOld: number;
  /** Har foydalanuvchiga birinchi hujjat bepul. */
  bonus: boolean;
}

export const MIN_PRICE = 1000;
export const MAX_PRICE = 10_000_000;

const envPrice = (name: string, fallback: number) => {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value >= MIN_PRICE ? value : fallback;
};

/** Ustunlik: admin panel → .env.local → lib/site.ts. */
export async function prices(): Promise<Prices> {
  return {
    doc: envPrice("DOC_PRICE", DOC_PRICE.now),
    docOld: DOC_PRICE.old,
    expert: envPrice("EXPERT_PRICE", EXPERT_PRICE.now),
    expertOld: EXPERT_PRICE.old,
    bonus: true,
    ...(await readRecord<Prices>("settings", "prices")),
  };
}

/** Xato bo'lsa — matni, aks holda tekshirilgan narxlar. */
export function parsePrices(body: Record<string, unknown>): Prices | string {
  const whole = (value: unknown) => (typeof value === "number" && Number.isInteger(value) ? value : NaN);
  const value: Prices = {
    doc: whole(body.doc),
    docOld: whole(body.docOld),
    expert: whole(body.expert),
    expertOld: whole(body.expertOld),
    bonus: body.bonus === true,
  };
  for (const price of [value.doc, value.expert]) {
    if (!(price >= MIN_PRICE && price <= MAX_PRICE)) return "Narx 1 000 dan 10 000 000 so'mgacha bo'lsin.";
  }
  for (const [old, now] of [[value.docOld, value.doc], [value.expertOld, value.expert]]) {
    if (!(old === 0 || (old > now && old <= MAX_PRICE))) {
      return "Ustidan chizilgan narx amaldagidan katta bo'lsin yoki bo'sh qoldiring.";
    }
  }
  if (value.expert <= value.doc) return "Mutaxassis tarifi oddiy hujjatdan qimmat bo'lishi kerak.";
  return value;
}

export const savePrices = (value: Prices) => writeRecord("settings", "prices", value);

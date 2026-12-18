import { readFileSync } from "node:fs";
import path from "node:path";
import { writeRecord } from "./db";

// To'lov sozlamalari: admin panel → .env.local. Kalitlar data/settings/payment.json da
// (0600) turadi va hech qachon brauzerga qaytarilmaydi.

/** Paneldan kiritiladigan sozlamalar; kaliti — .env.local dagi nomi. */
export const PAY_FIELDS = {
  ATMOS_CONSUMER_KEY: { label: "Consumer Key", re: /^[\x21-\x7e]{4,200}$/ },
  ATMOS_CONSUMER_SECRET: { label: "Consumer Secret", re: /^[\x21-\x7e]{4,200}$/ },
  ATMOS_STORE_ID: { label: "Store ID", re: /^[1-9]\d{0,9}$/ },
  LEGAL_STIR: { label: "STIR", re: /^(\d{9}|\d{14})$/ },
  LEGAL_NAME: { label: "Tashkilot nomi", re: /^.{3,150}$/ },
} as const;

export type PayField = keyof typeof PAY_FIELDS;
export type PayValues = Partial<Record<PayField, string>>;
export const SECRET_FIELDS: PayField[] = ["ATMOS_CONSUMER_KEY", "ATMOS_CONSUMER_SECRET"];

interface PayRecord {
  on: boolean;
  values: PayValues;
}

function saved(): PayRecord | null {
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), "data", "settings", "payment.json"), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    // Fayl matni (kalitlar) xatoga qo'shilib logga tushmasin.
    throw new Error("payment.json o'qilmadi");
  }
}

export const payValue = (name: PayField): string =>
  saved()?.values[name] || process.env[name]?.trim() || "";

/** Admin to'lovni o'chirib qo'ymaganmi. */
export const paySwitch = () => saved()?.on !== false;

export const savePayment = (value: PayRecord) => writeRecord("settings", "payment", value);

/** Formadan kelgan qiymatlar; xato bo'lsa — matni. Bo'sh maxfiy kalit eskisini saqlaydi. */
export function parsePayment(body: Record<string, unknown>): PayValues | string {
  const values: PayValues = {};
  for (const name of Object.keys(PAY_FIELDS) as PayField[]) {
    const raw = body[name];
    let value = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim() : "";
    if (name === "LEGAL_STIR") value = value.replace(/ /g, "");
    if (!value && SECRET_FIELDS.includes(name)) value = payValue(name);
    if (!value) continue;
    if (!PAY_FIELDS[name].re.test(value)) return `${PAY_FIELDS[name].label} noto'g'ri kiritilgan.`;
    values[name] = value;
  }
  return values;
}

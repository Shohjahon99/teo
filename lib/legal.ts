import { payValue } from "./pay-settings";
import { CONTACT_PHONE } from "./site";

/** Oferta va maxfiylik sahifalaridagi rekvizitlar (admin panel yoki .env.local dan). Bo'shi ko'rsatilmaydi. */
export function legalDetails(): [string, string][] {
  const rows: [string, string | undefined][] = [
    ["Ijrochi", LEGAL_NAME()],
    ["STIR", payValue("LEGAL_STIR")],
    ["Manzil", process.env.LEGAL_ADDRESS],
    ["Bank rekvizitlari", process.env.LEGAL_BANK],
    ["Telefon", CONTACT_PHONE],
  ];
  return rows.filter((row): row is [string, string] => Boolean(row[1]?.trim()));
}

export const LEGAL_NAME = () => payValue("LEGAL_NAME") || '"IT CENTER SURXON" MChJ';
export const LEGAL_DATE = "2026-yil 15-dekabr";

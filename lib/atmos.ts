// ATMOS Uzcard/Humo ekvayringi (API 1.0, 30.06.2026).
// Karta raqami, muddati va SMS-kod faqat uzatiladi: saqlanmaydi va logga yozilmaydi.

import { payValue } from "./pay-settings";

interface Config {
  base: string;
  key: string;
  secret: string;
  storeId: number;
}

function config(): Config | null {
  const key = payValue("ATMOS_CONSUMER_KEY");
  const secret = payValue("ATMOS_CONSUMER_SECRET");
  const storeId = Number(payValue("ATMOS_STORE_ID"));
  if (!key || !secret || !Number.isInteger(storeId) || storeId <= 0) return null;
  return { base: baseUrl(), key, secret, storeId };
}

/** Manzil paneldan o'zgartirilmaydi: karta ma'lumoti begona serverga ketmasin. */
const baseUrl = () => (process.env.ATMOS_BASE_URL?.trim() || "https://apigw.atmos.uz").replace(/\/$/, "");

export const atmosConfigured = () => config() !== null;

/** ATMOS rad etdi: pul yechilmagani aniq, matni mijozga ko'rsatiladi. */
export class AtmosRejected extends Error {}
/** Javob kelmadi yoki tushunarsiz: to'lov holati noma'lum. */
export class AtmosUnavailable extends Error {}

interface StoreTransaction {
  success_trans_id?: number | null;
  trans_id?: number;
  account?: string;
  amount?: number;
  confirmed?: boolean;
}
interface Reply {
  result?: { code?: string; description?: string };
  transaction_id?: number;
  store_transaction?: StoreTransaction | null;
  ofd_url?: string;
}

let token: { value: string; expiresAt: number; owner: string } | null = null;

async function send(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(40_000) });
  } catch {
    throw new AtmosUnavailable("ATMOS bilan aloqa yo'q");
  }
}

const requestToken = (base: string, key: string, secret: string) =>
  send(`${base}/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

/** Kalitlarni ATMOS qabul qiladimi: bo'lsa null, aks holda xato matni. Pul harakati yo'q. */
export async function keysError(key: string, secret: string): Promise<string | null> {
  try {
    const res = await requestToken(baseUrl(), key, secret);
    const data = (await res.json().catch(() => null)) as { access_token?: string } | null;
    if (res.ok && data?.access_token) return null;
    if (res.status >= 400 && res.status < 500) {
      return "ATMOS kalitlarni qabul qilmadi. Consumer Key va Consumer Secret'ni qayta nusxalang.";
    }
  } catch (error) {
    if (!(error instanceof AtmosUnavailable)) throw error;
  }
  return "ATMOS javob bermayapti. Birozdan keyin qayta urinib ko'ring.";
}

async function accessToken(c: Config): Promise<string> {
  // Kalitlar paneldan almashtirilsa, eski kalit tokeni ishlatilmaydi.
  const owner = `${c.key}:${c.secret}`;
  if (token && token.owner === owner && token.expiresAt > Date.now()) return token.value;
  const res = await requestToken(c.base, c.key, c.secret);
  const data = (await res.json().catch(() => null)) as {
    access_token?: string;
    expires_in?: number;
  } | null;
  if (!res.ok || !data?.access_token) {
    console.error("ATMOS token olinmadi, HTTP", res.status);
    throw new AtmosUnavailable("ATMOS token bermadi");
  }
  token = {
    owner,
    value: data.access_token,
    expiresAt: Date.now() + Math.max((data.expires_in ?? 3600) - 120, 30) * 1000,
  };
  return token.value;
}

async function call(path: string, body: Record<string, unknown>): Promise<Reply> {
  const c = config();
  if (!c) throw new AtmosUnavailable("ATMOS sozlanmagan");
  const request = async () =>
    send(c.base + path, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${await accessToken(c)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ store_id: c.storeId, ...body }),
    });
  let res = await request();
  if (res.status === 401) {
    // Token muddatidan oldin bekor bo'lgan; so'rov bajarilmagan, qaytarish xavfsiz.
    token = null;
    res = await request();
  }
  const data = (await res.json().catch(() => null)) as Reply | null;
  const code = data?.result?.code;
  if (!data || !code) {
    console.error("ATMOS kutilmagan javob:", path, "HTTP", res.status);
    throw new AtmosUnavailable("ATMOS kutilmagan javob berdi");
  }
  if (code !== "OK") {
    console.error("ATMOS rad etdi:", path, code);
    throw new AtmosRejected(data.result?.description?.slice(0, 200) || `To'lov rad etildi (${code})`);
  }
  return data;
}

/** Fiskal chek qatori. Kodlar soliq katalogidan olinadi; to'liq berilmasa, yuborilmaydi. */
function ofdItems(tiyin: number): Record<string, unknown> {
  const mxik = process.env.ATMOS_OFD_MXIK?.trim();
  const pack = process.env.ATMOS_OFD_PACKAGE?.trim();
  const tin = payValue("LEGAL_STIR");
  const vat = process.env.ATMOS_OFD_VAT?.trim();
  if (!mxik || !pack || !tin || !vat) return {};
  const detail = (key: string, value: string) => ({ key, value, status: 0, type: 0 });
  return {
    ofd_items: [
      {
        ofd_code: mxik,
        name: "Biznes-reja hujjatini tayyorlash xizmati",
        amount: tiyin,
        details: [
          detail("quantity", "1"),
          detail("package_code", pack),
          detail("mxik_code", mxik),
          detail("tin", tin),
          detail("vat", vat),
        ],
      },
    ],
  };
}

export interface Transaction {
  transactionId: number;
  transId?: number;
}

export async function createTransaction(tiyin: number, account: string): Promise<Transaction> {
  const terminal = process.env.ATMOS_TERMINAL_ID?.trim();
  const data = await call("/merchant/pay/create", {
    amount: tiyin,
    account,
    lang: "uz",
    ...(terminal ? { terminal_id: terminal } : {}),
    ...ofdItems(tiyin),
  });
  if (!data.transaction_id) throw new AtmosUnavailable("ATMOS tranzaksiya raqamini bermadi");
  return { transactionId: data.transaction_id, transId: data.store_transaction?.trans_id };
}

/** `expiry` — YYmm. Muvaffaqiyatli bo'lsa, karta egasiga SMS-kod ketadi. */
export async function sendSmsCode(transactionId: number, card: string, expiry: string): Promise<void> {
  await call("/merchant/pay/pre-apply", {
    transaction_id: transactionId,
    card_number: card,
    expiry,
  });
}

export interface PaidInfo {
  successTransId?: number;
  ofdUrl?: string;
}

/** Faqat aynan shu buyurtma va summa uchun tasdiqlangan tranzaksiya to'lov hisoblanadi. */
function paidInfo(data: Reply, account: string, tiyin: number): PaidInfo | null {
  const tx = data.store_transaction;
  if (!tx || tx.confirmed !== true || tx.account !== account || tx.amount !== tiyin) return null;
  return {
    successTransId: tx.success_trans_id ?? undefined,
    ofdUrl: data.ofd_url?.startsWith("https://") ? data.ofd_url : undefined,
  };
}

/** null — ATMOS "OK" dedi, lekin tasdiq yo'q: holatni `findPaid` bilan tekshirish kerak. */
export async function applyPayment(
  transactionId: number,
  otp: string,
  account: string,
  tiyin: number
): Promise<PaidInfo | null> {
  return paidInfo(
    await call("/merchant/pay/apply", { transaction_id: transactionId, otp }),
    account,
    tiyin
  );
}

/**
 * Tranzaksiya to'langanmi? ATMOS hujjatida `get` uchun bir joyda transaction_id,
 * boshqa joyda trans_id ko'rsatilgan — ikkalasi ham sinaladi, natija esa buyurtma
 * raqami bo'yicha solishtiriladi. Umuman topilmasa — AtmosUnavailable.
 */
export async function findPaid(
  tx: Transaction,
  account: string,
  tiyin: number
): Promise<PaidInfo | null> {
  let found = false;
  for (const id of [tx.transactionId, tx.transId]) {
    if (!id) continue;
    let data: Reply;
    try {
      data = await call("/merchant/pay/get", { transaction_id: id });
    } catch (error) {
      if (error instanceof AtmosRejected) continue;
      throw error;
    }
    if (data.store_transaction?.account !== account) continue;
    found = true;
    const paid = paidInfo(data, account, tiyin);
    if (paid) return paid;
  }
  if (!found) throw new AtmosUnavailable("Tranzaksiya holati aniqlanmadi");
  return null;
}

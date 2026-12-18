import { createHash, randomUUID } from "node:crypto";
import {
  AtmosRejected,
  AtmosUnavailable,
  applyPayment,
  atmosConfigured,
  createTransaction,
  findPaid,
  sendSmsCode,
  type PaidInfo,
  type Transaction,
} from "./atmos";
import { currentAdmin, currentUser } from "./auth";
import { listKeys, readRecord, withLock, writeRecord } from "./db";
import { paySwitch, payValue } from "./pay-settings";
import { prices } from "./settings";
import { modifyPlan } from "./store";
import type { StoredPlan } from "./types";

interface Attempt extends Transaction {
  /** ATMOS'dagi `account`: har bir urinish uchun alohida. */
  account: string;
  createdAt: string;
  /** otp — SMS-kod kutilmoqda; unknown — tasdiq yuborilgan, natija noma'lum. */
  status: "otp" | "unknown" | "failed" | "paid";
  otpTries: number;
}

/** doc — hujjatning o'zi; expert — hujjat va mutaxassis tekshiruvi. */
type PlanProduct = "doc" | "expert";
/** ready — bosh sahifadagi tayyor reja: har bir xaridorga alohida buyurtma. */
export type Product = PlanProduct | "ready";

export interface Review {
  /**
   * pending — navbatda; returned — matnni tuzatish kerak; redo — raqamlarni
   * o'zgartirib, hujjatni qayta (bepul) yaratish kerak; approved — tasdiqlangan.
   */
  status: "pending" | "returned" | "redo" | "approved";
  note?: string;
  by?: string;
  at?: string;
  /** Tasdiqlangan mazmun izi: keyin o'zgarsa, tasdiq kuchini yo'qotadi. */
  hash?: string;
}

export interface Order {
  planId: string;
  product: Product;
  userId: string;
  customer: string;
  /** Admin qo'lda ochgan (naqd yoki bepul): ATMOS to'lovi emas. */
  manual?: boolean;
  review?: Review;
  /** Hujjat qayta yaratilgan bo'lsa — yangi hujjat; tekshiruv o'shanda davom etadi. */
  movedTo?: string;
  /** So'm. */
  price: number;
  paidAt?: string;
  successTransId?: number;
  ofdUrl?: string;
  attempts: Attempt[];
}

/** To'lov faqat admin o'chirmagan, ATMOS kalitlari va oferta rekvizitlari to'liq bo'lsa yoqiladi. */
export const paymentsOn = () => paySwitch() && atmosConfigured() && Boolean(payValue("LEGAL_STIR"));

/** Yangi hujjat narxi. To'lov yoqilmagan bo'lsa 0 — bepul. */
export const documentPrice = async () => (paymentsOn() ? (await prices()).doc : 0);

const keyOf = (planId: string, product: PlanProduct) =>
  product === "doc" ? planId : `${planId}-expert`;
const readyKey = (readyId: string, userId: string) => `${readyId}-${userId}`;
const readOrder = (planId: string, product: PlanProduct) =>
  readRecord<Order>("orders", keyOf(planId, product));

/**
 * Mahsulot uchun hozir to'lanadigan summa; sotib bo'lmasa yoki olingan bo'lsa 0.
 * Hujjatga to'lagan mijoz mutaxassis uchun faqat farqni to'laydi.
 */
export async function amountDue(plan: StoredPlan, product: PlanProduct): Promise<number> {
  if (!plan.ownerId || (await readOrder(plan.id, "expert"))?.paidAt) return 0;
  const doc = await readOrder(plan.id, "doc");
  if (product === "doc") return doc?.paidAt ? 0 : (plan.price ?? 0);
  return paymentsOn() ? Math.max(1000, (await prices()).expert - (doc?.paidAt ? doc.price : 0)) : 0;
}

export type Access = "full" | "unpaid" | "login" | "denied";

/** Hisob joriy qilinishidan oldingi (egasiz) hujjatlar avvalgidek havola orqali ochiladi. */
export async function planAccess(plan: StoredPlan): Promise<Access> {
  if (!plan.ownerId) return "full";
  const user = await currentUser();
  if (!user) return "login";
  const reviewed = Boolean((await readOrder(plan.id, "expert"))?.paidAt);
  if (user.id !== plan.ownerId) {
    return (user.expert && reviewed) || (await currentAdmin()) ? "full" : "denied";
  }
  if (!plan.price || reviewed) return "full";
  return (await readOrder(plan.id, "doc"))?.paidAt ? "full" : "unpaid";
}

/** API javobi uchun: ruxsat bo'lsa null, aks holda xato va HTTP kod. */
export async function accessError(
  plan: StoredPlan
): Promise<{ error: string; status: number } | null> {
  switch (await planAccess(plan)) {
    case "full":
      return null;
    case "login":
      return { error: "Avval hisobingizga kiring.", status: 401 };
    case "unpaid":
      return { error: "Hujjat uchun to'lov qilinmagan.", status: 402 };
    default:
      return { error: "Hujjat topilmadi.", status: 404 };
  }
}

/** Mijozga ko'rsatiladigan xato. */
export class PayError extends Error {}

const UNKNOWN =
  "To'lov natijasi hali aniq emas. Qayta to'lamang: bir-ikki daqiqadan keyin \"Holatni tekshirish\" tugmasini bosing.";

async function save(order: Order): Promise<void> {
  const key =
    order.product === "ready"
      ? readyKey(order.planId, order.userId)
      : keyOf(order.planId, order.product);
  await writeRecord("orders", key, order);
}

async function markPaid(order: Order, attempt: Attempt, info: PaidInfo): Promise<void> {
  attempt.status = "paid";
  order.paidAt = new Date().toISOString();
  order.successTransId = info.successTransId;
  order.ofdUrl = info.ofdUrl;
  if (order.product === "expert") order.review = { status: "pending" };
  await save(order);
}

/** Natijasi noma'lum urinishlarni ATMOS'dan aniqlaydi. To'langan bo'lsa true. */
async function settle(order: Order): Promise<boolean> {
  if (order.paidAt) return true;
  for (const attempt of order.attempts) {
    if (attempt.status !== "unknown") continue;
    let info: PaidInfo | null;
    try {
      info = await findPaid(attempt, attempt.account, order.price * 100);
    } catch (error) {
      if (error instanceof AtmosUnavailable) throw new PayError(UNKNOWN);
      throw error;
    }
    if (info) {
      await markPaid(order, attempt, info);
      return true;
    }
    // Yaqinda yuborilgan tasdiq hali bajarilayotgan bo'lishi mumkin.
    if (Date.now() - Date.parse(attempt.createdAt) < 15 * 60 * 1000) throw new PayError(UNKNOWN);
    attempt.status = "failed";
    await save(order);
  }
  return false;
}

const locked = <T>(planId: string, fn: () => Promise<T>) => withLock(`order:${planId}`, fn);

const PRODUCTS: PlanProduct[] = ["doc", "expert"];

/** Oldingi urinishlar to'langanini tekshiradi; `justPaid` — aynan hozir aniqlangani. */
export async function checkPayment(
  plan: StoredPlan
): Promise<{ paid: boolean; justPaid: Order[] }> {
  return locked(plan.id, async () => {
    let paid = false;
    const justPaid: Order[] = [];
    for (const product of PRODUCTS) {
      const order = await readOrder(plan.id, product);
      if (!order || order.paidAt) continue;
      if (await settle(order)) {
        paid = true;
        justPaid.push(order);
      }
    }
    return { paid, justPaid };
  });
}

export async function startPayment(
  plan: StoredPlan,
  product: PlanProduct,
  shownPrice: unknown,
  customer: string,
  card: string,
  expiry: string
): Promise<{ paid: boolean }> {
  return locked(plan.id, async () => {
    const order: Order = (await readOrder(plan.id, product)) ?? {
      planId: plan.id,
      product,
      userId: plan.ownerId!,
      customer,
      price: 0,
      attempts: [],
    };
    if (await settle(order)) return { paid: true };
    // Boshqa tarif bo'yicha boshlangan to'lov: avval natijasi aniqlanadi,
    // kutilayotgan SMS-kodi bekor qilinadi — ikkalasi ham yechilib ketmasin.
    const other = await readOrder(plan.id, product === "doc" ? "expert" : "doc");
    if (other) {
      await settle(other);
      for (const old of other.attempts) if (old.status === "otp") old.status = "failed";
      await save(other);
    }
    const price = await amountDue(plan, product);
    if (!price) throw new PayError("Bu xizmat uchun to'lov kerak emas. Sahifani yangilang.");
    if (shownPrice !== price) throw new PayError("Narx o'zgargan. Sahifani yangilab, qayta urinib ko'ring.");
    return charge(order, price, card, expiry);
  });
}

/** Tranzaksiya ochib, kartaga SMS-kod yuboradi. Qulf ichida chaqiriladi. */
async function charge(
  order: Order,
  price: number,
  card: string,
  expiry: string
): Promise<{ paid: boolean }> {
  order.price = price;
  const account = randomUUID();
  try {
    const tx = await createTransaction(order.price * 100, account);
    await sendSmsCode(tx.transactionId, card, expiry);
    for (const old of order.attempts) if (old.status === "otp") old.status = "failed";
    order.attempts.push({
      ...tx,
      account,
      createdAt: new Date().toISOString(),
      status: "otp",
      otpTries: 0,
    });
    await save(order);
    return { paid: false };
  } catch (error) {
    if (error instanceof AtmosRejected) throw new PayError(error.message);
    if (error instanceof AtmosUnavailable) {
      throw new PayError("To'lov tizimi javob bermayapti, pul yechilmadi. Birozdan keyin urinib ko'ring.");
    }
    throw error;
  }
}

interface Confirmed {
  paid: boolean;
  /** Aynan shu so'rovda to'landi. */
  justPaid: boolean;
  price: number;
}

/** SMS-kodni tasdiqlaydi. */
export const confirmPayment = (plan: StoredPlan, product: PlanProduct, otp: string) =>
  locked(plan.id, async () => confirmOrder(await readOrder(plan.id, product), otp));

async function confirmOrder(order: Order | null, otp: string): Promise<Confirmed> {
  if (order?.paidAt) return { paid: true, justPaid: false, price: order.price };
  const attempt = order?.attempts.at(-1);
  if (!order || !attempt) throw new PayError("Avval karta ma'lumotini kiriting.");
  if (attempt.status === "unknown") {
    const paid = await settle(order);
    return { paid, justPaid: paid, price: order.price };
  }
  if (attempt.status !== "otp") throw new PayError("Kod eskirgan. Kartani qaytadan kiriting.");

  // So'rovdan oldin yoziladi: server shu payt o'chsa ham urinish unutilmaydi.
  attempt.status = "unknown";
  attempt.otpTries += 1;
  await save(order);

  let info: PaidInfo | null = null;
  try {
    info = await applyPayment(attempt.transactionId, otp, attempt.account, order.price * 100);
  } catch (error) {
    if (error instanceof AtmosRejected) {
      attempt.status = attempt.otpTries >= 5 ? "failed" : "otp";
      await save(order);
      throw new PayError(error.message);
    }
    if (!(error instanceof AtmosUnavailable)) throw error;
  }
  if (info) await markPaid(order, attempt, info);
  const paid = await settle(order);
  return { paid, justPaid: paid, price: order.price };
}

// ===== Tayyor rejalar =====

const readReady = (readyId: string, userId: string) =>
  readRecord<Order>("orders", readyKey(readyId, userId));
const lockedReady = <T>(readyId: string, userId: string, fn: () => Promise<T>) =>
  withLock(`order:${readyKey(readyId, userId)}`, fn);
const newReady = (readyId: string, userId: string, customer: string): Order => ({
  planId: readyId,
  product: "ready",
  userId,
  customer,
  price: 0,
  attempts: [],
});

/** Bir marta sotib olingan reja doim ochiq qoladi: narxi o'zgarsa ham, saytdan olinsa ham. */
export const ownsReady = async (readyId: string, userId: string) =>
  Boolean((await readReady(readyId, userId))?.paidAt);

/** Foydalanuvchi sotib olgan rejalar. */
export async function readyOf(userId: string): Promise<string[]> {
  const keys = (await listKeys("orders")).filter((key) => key.endsWith(`-${userId}`));
  const orders = await Promise.all(keys.map((key) => readRecord<Order>("orders", key)));
  return orders.flatMap((order) => (order?.paidAt && order.product === "ready" ? [order.planId] : []));
}

/** Har bir rejani sotib olganlar va to'lovi tugallanmaganlar soni. */
export async function readyOrders(readyId: string): Promise<Order[]> {
  const keys = (await listKeys("orders")).filter((key) => key.startsWith(`${readyId}-`));
  const orders = await Promise.all(keys.map((key) => readRecord<Order>("orders", key)));
  return orders.filter((order): order is Order => order?.product === "ready");
}

export const startReady = (
  item: { id: string; price: number },
  userId: string,
  shownPrice: unknown,
  customer: string,
  card: string,
  expiry: string
) =>
  lockedReady(item.id, userId, async () => {
    const order = (await readReady(item.id, userId)) ?? newReady(item.id, userId, customer);
    if (await settle(order)) return { paid: true };
    if (!paymentsOn() || !item.price) {
      throw new PayError("Bu reja uchun to'lov kerak emas. Sahifani yangilang.");
    }
    if (shownPrice !== item.price) {
      throw new PayError("Narx o'zgargan. Sahifani yangilab, qayta urinib ko'ring.");
    }
    return charge(order, item.price, card, expiry);
  });

export const confirmReady = (readyId: string, userId: string, otp: string) =>
  lockedReady(readyId, userId, async () => confirmOrder(await readReady(readyId, userId), otp));

export const checkReady = (readyId: string, userId: string) =>
  lockedReady(readyId, userId, async () => {
    const order = await readReady(readyId, userId);
    if (!order) return { paid: false, justPaid: [] as Order[] };
    if (order.paidAt) return { paid: true, justPaid: [] as Order[] };
    const paid = await settle(order);
    return { paid, justPaid: paid ? [order] : [] };
  });

/** Admin: naqd to'lagan mijozga ochadi; kutilayotgan SMS-kodlar bekor qilinadi. */
export const grantReady = (readyId: string, userId: string, customer: string) =>
  lockedReady(readyId, userId, async () => {
    const order = (await readReady(readyId, userId)) ?? newReady(readyId, userId, customer);
    if (await settle(order)) return "Bu mijozda reja allaqachon ochiq.";
    for (const old of order.attempts) if (old.status === "otp") old.status = "failed";
    await save({ ...order, price: 0, manual: true, paidAt: new Date().toISOString() });
    return null;
  });

// ===== Mutaxassis tekshiruvi =====

/** Hujjat mazmuni izi. Lotin/kirill almashtirish mazmunni o'zgartirmaydi. */
export function contentHash(plan: StoredPlan): string {
  const content = [{ ...plan.input, script: undefined }, plan.sections, plan.images ?? []];
  return createHash("sha256").update(JSON.stringify(content)).digest("hex");
}

export interface ReviewView extends Review {
  /** Tasdiqdan keyin hujjat o'zgartirilgan. */
  stale: boolean;
  movedTo?: string;
}

export async function planReview(plan: StoredPlan): Promise<ReviewView | null> {
  const order = await readOrder(plan.id, "expert");
  if (!order?.paidAt || !order.review) return null;
  const stale = order.review.status === "approved" && order.review.hash !== contentHash(plan);
  return { ...order.review, stale, movedTo: order.movedTo };
}

/** Hujjat oxiridagi tasdiq yozuvi uchun; tasdiq yo'q yoki eskirgan bo'lsa undefined. */
export async function planApproval(
  plan: StoredPlan
): Promise<{ by: string; at: string } | undefined> {
  const review = await planReview(plan);
  return review?.status === "approved" && !review.stale && !review.movedTo
    ? { by: review.by!, at: review.at! }
    : undefined;
}

/** Mutaxassis qarori. Ko'rilgan mazmun (`hash`) o'zgargan bo'lsa rad etiladi. */
export async function decideReview(
  plan: StoredPlan,
  status: "approved" | "returned" | "redo",
  by: string,
  note: string,
  hash: unknown
): Promise<string | null> {
  return locked(plan.id, async () => {
    const order = await readOrder(plan.id, "expert");
    if (!order?.paidAt || order.movedTo) return "Buyurtma topilmadi.";
    if (order.review?.status !== "pending") return "Bu hujjat bo'yicha qaror berilgan.";
    if (hash !== contentHash(plan)) return "Hujjat hozirgina o'zgardi. Sahifani yangilab, qayta ko'ring.";
    order.review = {
      status,
      by,
      note: note || undefined,
      at: new Date().toISOString(),
      hash: status === "approved" ? contentHash(plan) : undefined,
    };
    await save(order);
    return null;
  });
}

/** Mijoz tuzatgan hujjatni qayta tekshiruvga yuboradi. */
export async function resubmitReview(plan: StoredPlan): Promise<boolean> {
  return locked(plan.id, async () => {
    const order = await readOrder(plan.id, "expert");
    const review = await planReview(plan);
    if (!order || !review || review.movedTo) return false;
    if (review.status !== "returned" && !review.stale) return false;
    order.review = { status: "pending", note: review.note };
    await save(order);
    return true;
  });
}

/** Mutaxassis qayta yaratishni so'ragan bo'lsa true: yangi hujjat bepul bo'ladi. */
export async function canRedo(planId: string, userId: string): Promise<boolean> {
  const order = await readOrder(planId, "expert");
  return Boolean(
    order?.paidAt && order.userId === userId && order.review?.status === "redo" && !order.movedTo
  );
}

/** Yangi hujjatni saqlaydi va to'langan tekshiruvni unga o'tkazadi; huquq bo'lmasa null. */
export async function redoPlan(
  oldId: string,
  userId: string,
  savePlan: () => Promise<StoredPlan>
): Promise<StoredPlan | null> {
  return locked(oldId, async () => {
    if (!(await canRedo(oldId, userId))) return null;
    const order = (await readOrder(oldId, "expert"))!;
    const plan = await savePlan();
    await save({
      ...order,
      planId: plan.id,
      review: { status: "pending", note: order.review?.note },
    });
    await save({ ...order, movedTo: plan.id });
    return plan;
  });
}

/** To'langan tekshiruvlar: avval navbatdagilar, eskisi birinchi. */
export async function reviewQueue(): Promise<Order[]> {
  const keys = (await listKeys("orders")).filter((key) => key.endsWith("-expert"));
  const orders = await Promise.all(keys.map((key) => readRecord<Order>("orders", key)));
  const waiting = (order: Order) => (order.review?.status === "pending" ? 0 : 1);
  return orders
    .filter((order): order is Order => Boolean(order?.paidAt && !order.movedTo))
    .sort((a, b) => waiting(a) - waiting(b) || a.paidAt!.localeCompare(b.paidAt!));
}

// ===== Admin =====

/** ATMOS orqali to'langan va natijasi noaniq buyurtmalar, yangisi birinchi. */
export async function allOrders(): Promise<Order[]> {
  const orders = await Promise.all(
    (await listKeys("orders")).map((key) => readRecord<Order>("orders", key))
  );
  const date = (order: Order) => order.paidAt ?? order.attempts.at(-1)?.createdAt ?? "";
  return orders
    .filter((order): order is Order => Boolean(order && !order.movedTo))
    .filter((order) => order.paidAt || order.attempts.some((a) => a.status === "unknown"))
    .sort((a, b) => date(b).localeCompare(date(a)));
}

/**
 * Hujjatni (doc) yoki mutaxassis tekshiruvini (expert) to'lovsiz ochadi.
 * Kutilayotgan SMS-kodlar bekor qilinadi: mijozdan ustiga pul yechilmasin.
 */
export async function openManually(
  plan: StoredPlan,
  product: PlanProduct,
  customer: string
): Promise<string | null> {
  return locked(plan.id, async () => {
    if (!plan.ownerId) return "Eski (egasiz) hujjat baribir ochiq.";
    for (const item of PRODUCTS) {
      const order = await readOrder(plan.id, item);
      if (!order) continue;
      if (order.movedTo) return "Tekshiruv yangi hujjatga o'tgan, o'shani oching.";
      if ((await settle(order)) && (item === product || item === "expert")) return "Bu allaqachon ochilgan.";
      for (const old of order.attempts) if (old.status === "otp") old.status = "failed";
      await save(order);
    }
    if (product === "doc") {
      if (!plan.price) return "Bu hujjat allaqachon ochiq.";
      await modifyPlan(plan.id, (fresh) => ({ ...fresh, price: 0 }));
      return null;
    }
    const old = await readOrder(plan.id, "expert");
    await save({
      planId: plan.id,
      product: "expert",
      userId: plan.ownerId,
      customer,
      price: 0,
      attempts: old?.attempts ?? [],
      manual: true,
      paidAt: new Date().toISOString(),
      review: { status: "pending" },
    });
    return null;
  });
}

/** Admin ro'yxati uchun holat. */
export async function planStatus(
  plan: StoredPlan
): Promise<{ text: string; tone: "good" | "warn" | "info" | "muted"; unpaid: boolean; canExpert: boolean }> {
  if (!plan.ownerId) return { text: "eski, havola bilan ochiq", tone: "muted", unpaid: false, canExpert: false };
  const review = await planReview(plan);
  if (review) {
    const names = {
      pending: "tekshiruv kutmoqda",
      returned: "mijoz tuzatmoqda",
      redo: "mijoz raqamlarni tuzatmoqda",
      approved: "mutaxassis tasdiqlagan",
    };
    const text = review.movedTo ? "eski nusxa" : review.stale ? "tasdiqdan keyin o'zgargan" : names[review.status];
    const tone =
      review.movedTo ? "muted" : review.stale || review.status === "pending" ? "warn" : review.status === "approved" ? "good" : "info";
    return { text, tone, unpaid: false, canExpert: false };
  }
  if (!plan.price) return { text: "bepul", tone: "muted", unpaid: false, canExpert: true };
  const paid = Boolean((await readOrder(plan.id, "doc"))?.paidAt);
  return { text: paid ? "to'langan" : "to'lov kutilmoqda", tone: paid ? "good" : "warn", unpaid: !paid, canExpert: true };
}

import { randomUUID } from "node:crypto";
import { currentAdmin, currentUser } from "./auth";
import { listKeys, readRecord, withLock, writeRecord } from "./db";
import { applicantOf, normalizeApostrophes } from "./document";
import { ownsReady } from "./orders";
import type { StoredPlan } from "./types";

/** Bosh sahifadagi tayyor reja: admin hujjatining rekvizitsiz nusxasi. */
export interface Ready {
  id: string;
  title: string;
  text: string;
  /** So'm. 0 — bepul. */
  price: number;
  visible: boolean;
  createdAt: string;
  downloads: number;
  /** `plan.id` — asl hujjat (rasmlar o'sha yerdan o'qiladi). */
  plan: StoredPlan;
}

const BLANK = "______________";

/** Tashkilot, rahbar va ta'sischi nomlarini matndan ham olib tashlaydi. */
function withoutIdentity(plan: StoredPlan): StoredPlan {
  const { input } = plan;
  const bare = (name: string) =>
    /["«“„]([^"»”“]+)["»”“]/.exec(name)?.[1] ??
    name.replace(/(^|\s)(MChJ|MCHJ|XK|AJ|QK|OK|YTT|FX|OOO|ООО|ЧП|ИП|АО|СП)(?=\s|$)/g, " ");
  const tidy = (name: string) => normalizeApostrophes(name).replace(/\s+/g, " ").trim();
  // Odam ismlari matnda to'liq ham, faqat familiya bo'lib ham uchraydi.
  const people = [
    input.director ?? "",
    ...(input.founders ?? "").split(/[,;\n]/),
    ...(applicantOf(input) === "company" ? [] : [input.companyName]),
  ].map((name) => tidy(name.replace(/[\d%()–—]+|\s-\s/g, " ")));
  const names = [
    tidy(input.companyName),
    tidy(bare(input.companyName)),
    ...people,
    ...people.map((name) => tidy(bare(name))),
    ...people.flatMap((name) => bare(name).split(/[\s.]+/).filter((word) => word.length >= 5)),
    input.stir ?? "",
    ...[input.registration, input.bankDetails].flatMap((value) => (value ?? "").match(/\d{5,}/g) ?? []),
  ].filter((name) => name.length >= 4);
  // Katta-kichik harf farqlanadi: "Asal" MChJ nomi matndagi "asal" so'zini buzmasin.
  const found = [...new Set(names.flatMap((name) => [name, name.toUpperCase()]))]
    .sort((a, b) => b.length - a.length)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+"));
  const pattern = found.length ? new RegExp(`(?<![\\p{L}\\d])(?:${found.join("|")})`, "gu") : null;
  const clean = (text: string) => (pattern ? normalizeApostrophes(text).replace(pattern, BLANK) : text);
  return {
    ...plan,
    ownerId: undefined,
    readiness: undefined,
    fixes: undefined,
    input: {
      ...input,
      applicantType: applicantOf(input),
      companyName: BLANK,
      director: "",
      founders: "",
      stir: "",
      registration: "",
      bankDetails: "",
      projectName: clean(input.projectName),
      collateralItems: (input.collateralItems ?? []).map((item) => ({ ...item, description: "" })),
    },
    sections: Object.fromEntries(
      Object.entries(plan.sections).map(([key, text]) => [key, typeof text === "string" ? clean(text) : text])
    ) as unknown as StoredPlan["sections"],
    images: plan.images?.map((image) => ({ ...image, caption: image.caption && clean(image.caption) })),
  };
}

export async function loadReady(id: unknown): Promise<Ready | null> {
  return typeof id === "string" && /^[a-f0-9-]{36}$/i.test(id) ? readRecord<Ready>("ready", id) : null;
}

/** Yangisi birinchi. */
export async function allReady(): Promise<Ready[]> {
  const items = await Promise.all((await listKeys("ready")).map((key) => readRecord<Ready>("ready", key)));
  return items
    .filter((item): item is Ready => item !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export const publicReady = async () => (await allReady()).filter((item) => item.visible);

/** Yashirin holatda qo'shadi: admin avval ko'rib chiqadi. */
export async function addReady(plan: StoredPlan): Promise<Ready> {
  const copy = withoutIdentity(plan);
  const item: Ready = {
    id: randomUUID(),
    title: copy.input.projectName.slice(0, 100),
    text: (copy.input.industry || copy.input.productName || "").slice(0, 200),
    price: 0,
    visible: false,
    createdAt: new Date().toISOString(),
    downloads: 0,
    plan: copy,
  };
  await writeRecord("ready", item.id, item);
  return item;
}

export async function modifyReady(id: string, change: Partial<Ready> | ((item: Ready) => Partial<Ready>)) {
  return withLock(`ready:${id}`, async () => {
    const item = await loadReady(id);
    if (!item) return null;
    const next = { ...item, ...(typeof change === "function" ? change(item) : change) };
    await writeRecord("ready", id, next);
    return next;
  });
}

/** Asl hujjatdan qayta nusxa oladi. Yangi matn tekshirilmagani uchun saytdan vaqtincha olinadi. */
export const refreshReady = (id: string, plan: StoredPlan) =>
  modifyReady(id, { plan: withoutIdentity(plan), visible: false });

export type ReadyAccess = "full" | "buy" | "hidden";

export async function readyAccess(item: Ready): Promise<ReadyAccess> {
  if (item.visible && !item.price) return "full";
  const user = await currentUser();
  if (user && (await ownsReady(item.id, user.id))) return "full";
  if (user?.admin && (await currentAdmin())) return "full";
  return item.visible ? "buy" : "hidden";
}

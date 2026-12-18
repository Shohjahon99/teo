import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Redis } from "@upstash/redis";
import { withLock } from "./db";
import type { StoredPlan } from "./types";

// Saqlash joyi:
// - Redis (Upstash) kalitlari bo'lsa — Redis'ga yoziladi. Vercel'da shunday
//   bo'lishi shart, chunki u yerda diskka yozib bo'lmaydi.
// - Aks holda (lokal ishlab chiqish, VPS) — data/plans/<id>.json fayliga.

const DATA_DIR = path.join(process.cwd(), "data", "plans");
const KEY_PREFIX = "plan:";

let redisClient: Redis | null | undefined;

function getRedis(): Redis | null {
  if (redisClient !== undefined) return redisClient;
  // Vercel Marketplace (Upstash) integratsiyasi KV_REST_API_* nomlarini beradi,
  // Upstash'ning o'zi esa UPSTASH_REDIS_REST_* nomlarini ishlatadi.
  const url =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  redisClient = url && token ? new Redis({ url, token }) : null;
  return redisClient;
}

function assertValidId(id: string): void {
  // ID URL'dan keladi — path traversal va noto'g'ri kalitlarni oldini olamiz.
  if (!/^[a-f0-9-]{36}$/i.test(id)) {
    throw new Error("Noto'g'ri reja identifikatori");
  }
}

function filePathFor(id: string): string {
  assertValidId(id);
  return path.join(DATA_DIR, `${id}.json`);
}

export async function savePlan(
  plan: Omit<StoredPlan, "id" | "createdAt">
): Promise<StoredPlan> {
  const stored: StoredPlan = {
    ...plan,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };

  const redis = getRedis();
  if (redis) {
    await redis.set(KEY_PREFIX + stored.id, JSON.stringify(stored));
    return stored;
  }

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(
    filePathFor(stored.id),
    JSON.stringify(stored, null, 2),
    "utf8"
  );
  return stored;
}

/** Mavjud rejani o'sha id bilan qayta yozadi (tahrirlashdan keyin). */
export async function updatePlan(plan: StoredPlan): Promise<StoredPlan> {
  assertValidId(plan.id);
  const stored: StoredPlan = { ...plan, updatedAt: new Date().toISOString() };
  const redis = getRedis();
  if (redis) {
    await redis.set(KEY_PREFIX + stored.id, JSON.stringify(stored));
    return stored;
  }
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(
    filePathFor(stored.id),
    JSON.stringify(stored, null, 2),
    "utf8"
  );
  return stored;
}

/**
 * O'qish-o'zgartirish-yozishni navbat bilan bajaradi: matn tahriri va rasm
 * qo'shish bir vaqtda bo'lsa, biri ikkinchisini o'chirib yubormaydi.
 */
export async function modifyPlan(
  id: string,
  change: (plan: StoredPlan) => StoredPlan
): Promise<StoredPlan> {
  return withLock(`plan:${id}`, async () => {
    const plan = await loadPlan(id);
    if (!plan) throw new Error("Hujjat topilmadi");
    return updatePlan(change(plan));
  });
}

/** Hujjatlar, oxirgi o'zgargani birinchi (faqat faylda saqlashda). */
export async function listPlanIds(): Promise<string[]> {
  try {
    const files = (await readdir(DATA_DIR)).filter((file) => file.endsWith(".json"));
    const times = await Promise.all(
      files.map(async (file) => ({
        id: file.slice(0, -5),
        time: (await stat(path.join(DATA_DIR, file))).mtimeMs,
      }))
    );
    return times.sort((a, b) => b.time - a.time).map((item) => item.id);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export async function loadPlan(id: string): Promise<StoredPlan | null> {
  try {
    assertValidId(id);
    const redis = getRedis();
    if (redis) {
      // @upstash/redis JSON satrni avtomatik obyektga aylantiradi.
      const value = await redis.get<StoredPlan | string>(KEY_PREFIX + id);
      if (value == null) return null;
      return typeof value === "string"
        ? (JSON.parse(value) as StoredPlan)
        : value;
    }
    const content = await readFile(filePathFor(id), "utf8");
    return JSON.parse(content) as StoredPlan;
  } catch {
    return null;
  }
}

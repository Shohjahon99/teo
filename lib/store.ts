import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Redis } from "@upstash/redis";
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

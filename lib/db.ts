import { randomBytes } from "node:crypto";
import { appendFile, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Foydalanuvchi, sessiya va buyurtmalar: data/<tur>/<kalit>.json.
// Bitta serverli (VPS, bitta jarayon) joylashuvga mo'ljallangan.

type Kind = "users" | "sessions" | "orders" | "settings" | "ready";

function fileFor(kind: Kind, key: string): string {
  if (!/^[a-z0-9-]{6,80}$/i.test(key)) throw new Error("Noto'g'ri kalit");
  return path.join(process.cwd(), "data", kind, `${key}.json`);
}

/** Yozuv yo'q bo'lsa null; fayl buzilgan yoki o'qilmasa — xato (jim o'tmaydi). */
export async function readRecord<T>(kind: Kind, key: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(fileFor(kind, key), "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

/** Avval vaqtinchalik faylga yoziladi: yozish yarmida uzilsa ham eski yozuv butun qoladi. */
export async function writeRecord(kind: Kind, key: string, value: unknown): Promise<void> {
  const file = fileFor(kind, key);
  await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  const temp = `${file}.${randomBytes(6).toString("hex")}.tmp`;
  await writeFile(temp, JSON.stringify(value, null, 2), { encoding: "utf8", mode: 0o600 });
  await rename(temp, file);
}

const AUDIT = () => path.join(process.cwd(), "data", "audit.jsonl");

/** Admin amallari jurnali: faqat qo'shiladi. Parol va kodlar yozilmaydi. */
export async function audit(admin: string, action: string): Promise<void> {
  await mkdir(path.dirname(AUDIT()), { recursive: true });
  const line = JSON.stringify({ at: new Date().toISOString(), admin, action });
  await appendFile(AUDIT(), `${line}\n`, { mode: 0o600 });
}

export async function lastAudit(count: number): Promise<{ at: string; admin: string; action: string }[]> {
  try {
    const lines = (await readFile(AUDIT(), "utf8")).trim().split("\n").slice(-count);
    return lines.reverse().map((line) => JSON.parse(line));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

/** Turdagi barcha kalitlar. */
export async function listKeys(kind: Kind): Promise<string[]> {
  try {
    const files = await readdir(path.join(process.cwd(), "data", kind));
    return files.filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export async function deleteRecord(kind: Kind, key: string): Promise<void> {
  await rm(fileFor(kind, key), { force: true });
}

// Route'lar alohida yig'ilishi mumkin, shuning uchun umumiy holat globalThis'da.
const shared = globalThis as typeof globalThis & {
  __teoLocks?: Map<string, Promise<unknown>>;
  __teoHits?: Map<string, number[]>;
};
const locks: Map<string, Promise<unknown>> = (shared.__teoLocks ??= new Map());
const hits: Map<string, number[]> = (shared.__teoHits ??= new Map());

/** Bitta kalit bo'yicha amallarni navbat bilan bajaradi (ikki marta to'lovdan himoya). */
export async function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const previous = locks.get(key) ?? Promise.resolve();
  const run = previous.then(fn, fn);
  const tail = run.catch(() => undefined);
  locks.set(key, tail);
  try {
    return await run;
  } finally {
    if (locks.get(key) === tail) locks.delete(key);
  }
}

/** Urinishni hisoblaydi; `windowMs` ichida `max` dan oshsa — false. */
export function allow(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (hits.size > 5000) {
    for (const [k, list] of hits) {
      if (now - (list.at(-1) ?? 0) > 24 * 60 * 60 * 1000) hits.delete(k);
    }
  }
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  hits.set(key, [...recent, now]);
  return true;
}

import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StoredPlan } from "./types";

const DATA_DIR = path.join(process.cwd(), "data", "plans");

function filePathFor(id: string): string {
  // ID faqat bizning generatorimizdan keladi, lekin URL'dan ham o'tadi —
  // shuning uchun path traversal'ni oldini olish uchun formatni tekshiramiz.
  if (!/^[a-f0-9-]{36}$/i.test(id)) {
    throw new Error("Noto'g'ri reja identifikatori");
  }
  return path.join(DATA_DIR, `${id}.json`);
}

export async function savePlan(
  plan: Omit<StoredPlan, "id" | "createdAt">
): Promise<StoredPlan> {
  await mkdir(DATA_DIR, { recursive: true });
  const stored: StoredPlan = {
    ...plan,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  await writeFile(
    filePathFor(stored.id),
    JSON.stringify(stored, null, 2),
    "utf8"
  );
  return stored;
}

export async function loadPlan(id: string): Promise<StoredPlan | null> {
  try {
    const content = await readFile(filePathFor(id), "utf8");
    return JSON.parse(content) as StoredPlan;
  } catch {
    return null;
  }
}

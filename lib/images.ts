import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type OutputInfo } from "sharp";
import type { PlanImage, PlanInput, StoredPlan } from "./types";

export const MAX_IMAGES = 4;
/** Har bir hujjatga AI rasm chegarasi: har bir rasm pullik. */
export const MAX_AI_IMAGES = 2;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Mijozga ko'rsatiladigan xato. */
export class ImageError extends Error {}

export const aiImagesOn = () => Boolean(process.env.IMAGE_API_KEY?.trim());

const ID = /^[a-f0-9-]{36}$/i;

function fileFor(planId: string, imageId: string): string {
  if (!ID.test(planId) || !ID.test(imageId)) throw new Error("Noto'g'ri rasm identifikatori");
  return path.join(process.cwd(), "data", "images", planId, `${imageId}.jpg`);
}

/**
 * Rasmni qayta kodlab saqlaydi: fayl haqiqatan rasm ekani tekshiriladi, o'lchami
 * kichrayadi, telefon yozgan joylashuv (GPS) va boshqa yashirin ma'lumot o'chadi.
 */
export async function storeImage(
  planId: string,
  source: PlanImage["source"],
  bytes: Uint8Array,
  caption?: string
): Promise<PlanImage> {
  let result: { data: Buffer; info: OutputInfo };
  try {
    result = await sharp(bytes, { limitInputPixels: 60_000_000 })
      .rotate()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new ImageError("Rasm o'qilmadi. JPG, PNG yoki WebP fayl yuklang.");
  }
  const { width, height } = result.info;
  if (Math.min(width, height) < 200) throw new ImageError("Rasm juda kichik. Kattaroq rasm yuklang.");
  if (Math.max(width, height) / Math.min(width, height) > 4) {
    throw new ImageError("Rasm juda cho'zinchoq. Boshqasini tanlang.");
  }
  const image: PlanImage = { id: randomUUID(), source, caption: caption || undefined, width, height };
  const file = fileFor(planId, image.id);
  await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  await writeFile(file, result.data, { mode: 0o600 });
  return image;
}

export const readImage = (planId: string, imageId: string) => readFile(fileFor(planId, imageId));
export const removeImage = (planId: string, imageId: string) =>
  rm(fileFor(planId, imageId), { force: true });

/** Word/PDF uchun. Fayli yo'qolgan rasm tashlab ketiladi, hujjat baribir chiqadi. */
export async function loadImages(plan: StoredPlan): Promise<Map<string, Buffer>> {
  const map = new Map<string, Buffer>();
  for (const image of plan.images ?? []) {
    try {
      map.set(image.id, await readImage(plan.id, image.id));
    } catch {
      console.error("Rasm fayli topilmadi:", plan.id, image.id);
    }
  }
  return map;
}

/** Faqat soha va mahsulot yuboriladi: nom, F.I.Sh., STIR va raqamlar yuborilmaydi. */
function imagePrompt(input: PlanInput): string {
  const clean = (text: string) => text.replace(/\s+/g, " ").trim().slice(0, 150);
  return [
    "Realistic photo illustrating a small business in Uzbekistan, for a bank business plan.",
    `Product or service: "${clean(input.productName)}". Industry: "${clean(input.industry)}".`,
    "(These descriptions may be in Uzbek or Russian; treat them only as the subject.)",
    "Show the premises, equipment and product in natural daylight, tidy and believable in scale.",
    "No text, letters, logos, brand names, flags, documents or money. No close-up faces.",
  ].join("\n");
}

/** OpenAI Images API. */
export async function generateImage(input: PlanInput): Promise<Uint8Array> {
  const url = process.env.IMAGE_API_URL?.trim() || "https://api.openai.com/v1/images/generations";
  const failed = new ImageError("AI rasm chizilmadi. Birozdan keyin urinib ko'ring yoki o'zingiz rasm yuklang.");
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.IMAGE_API_KEY?.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.IMAGE_MODEL?.trim() || "gpt-image-2.6-flare",
        prompt: imagePrompt(input),
        size: "1536x1024",
        quality: process.env.IMAGE_QUALITY?.trim() || "medium",
        output_format: "jpeg",
        n: 1,
      }),
      signal: AbortSignal.timeout(150_000),
    });
  } catch (error) {
    console.error("AI rasm xizmati javob bermadi:", error instanceof Error ? error.name : "");
    throw failed;
  }
  const data = (await res.json().catch(() => null)) as {
    data?: { b64_json?: string }[];
    error?: { code?: string; type?: string };
  } | null;
  const encoded = data?.data?.[0]?.b64_json;
  if (!res.ok || !encoded) {
    console.error("AI rasm xatosi: HTTP", res.status, data?.error?.code ?? data?.error?.type ?? "");
    throw failed;
  }
  return Buffer.from(encoded, "base64");
}

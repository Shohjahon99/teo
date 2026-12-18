import { NextResponse } from "next/server";
import {
  ImageError,
  MAX_AI_IMAGES,
  MAX_IMAGES,
  MAX_UPLOAD_BYTES,
  aiImagesOn,
  generateImage,
  removeImage,
  storeImage,
} from "@/lib/images";
import { accessError } from "@/lib/orders";
import { loadPlan, modifyPlan } from "@/lib/store";
import type { PlanImage } from "@/lib/types";

export const maxDuration = 180;

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
const FULL = `Bitta hujjatga ko'pi bilan ${MAX_IMAGES} ta rasm qo'yiladi.`;

/** Rasmni hujjatga yozadi; joy qolmagan bo'lsa fayl o'chiriladi. */
async function attach(planId: string, image: PlanImage): Promise<void> {
  try {
    await modifyPlan(planId, (plan) => {
      const images = plan.images ?? [];
      if (images.length >= MAX_IMAGES) throw new ImageError(FULL);
      return { ...plan, images: [...images, image] };
    });
  } catch (error) {
    await removeImage(planId, image.id);
    throw error;
  }
}

/** POST /api/plan/{id}/image — fayl (multipart: file, caption) yoki AI rasm (JSON). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const plan = await loadPlan((await params).id);
  if (!plan) return fail("Hujjat topilmadi.", 404);
  const denied = await accessError(plan);
  if (denied) return fail(denied.error, denied.status);
  // Egasiz (eski) hujjat havolasini bilgan har kim rasm qo'sha olmasin.
  if (!plan.ownerId) return fail("Eski hujjatga rasm qo'shib bo'lmaydi.", 403);
  if ((plan.images?.length ?? 0) >= MAX_IMAGES) return fail(FULL);

  try {
    if (request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      if (Number(request.headers.get("content-length")) > MAX_UPLOAD_BYTES + 100_000) {
        return fail("Rasm 10 MB dan oshmasin.", 413);
      }
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File) || !file.size) return fail("Rasm tanlang.");
      if (file.size > MAX_UPLOAD_BYTES) return fail("Rasm 10 MB dan oshmasin.", 413);
      const caption = String(form.get("caption") ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
      const bytes = new Uint8Array(await file.arrayBuffer());
      await attach(plan.id, await storeImage(plan.id, "upload", bytes, caption));
      return NextResponse.json({ ok: true });
    }

    if (!aiImagesOn()) return fail("AI rasm hozircha ulanmagan.", 503);
    // Limit chaqiruvdan oldin band qilinadi: ikki marta bosish ortiqcha pul sarflamaydi.
    await modifyPlan(plan.id, (fresh) => {
      const used = fresh.aiImagesUsed ?? 0;
      if (used >= MAX_AI_IMAGES) {
        throw new ImageError(`Bitta hujjatga ${MAX_AI_IMAGES} tagacha AI rasm yaratiladi. O'zingiz rasm yuklashingiz mumkin.`);
      }
      return { ...fresh, aiImagesUsed: used + 1 };
    });
    let bytes: Uint8Array;
    try {
      bytes = await generateImage(plan.input);
    } catch (error) {
      await modifyPlan(plan.id, (fresh) => ({
        ...fresh,
        aiImagesUsed: Math.max(0, (fresh.aiImagesUsed ?? 1) - 1),
      }));
      throw error;
    }
    await attach(plan.id, await storeImage(plan.id, "ai", bytes));
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ImageError) return fail(error.message);
    console.error("Rasm xatosi:", error);
    return fail("Rasm saqlanmadi. Qayta urinib ko'ring.", 500);
  }
}

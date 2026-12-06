import { NextResponse } from "next/server";
import { SECTION_KEYS, type SectionKey } from "@/lib/prompt";
import { loadPlan, updatePlan } from "@/lib/store";
import type { Script } from "@/lib/types";

const MAX_SECTION_LENGTH = 20_000;

/**
 * PATCH /api/plan/{id} — tahrirlangan matn bo'limlarini va/yoki o'zbek
 * hujjat yozuvini (script: "latin" | "cyrillic") saqlaydi.
 * Faqat matn o'zgaradi; raqamlar va jadvallar kiritilgan ma'lumotlardan
 * hisoblanadi, shuning uchun ular bu yerda qabul qilinmaydi.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const plan = await loadPlan(id);
  if (!plan) {
    return NextResponse.json({ error: "Hujjat topilmadi." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Noto'g'ri so'rov." }, { status: 400 });
  }
  const obj = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const incoming = obj.sections;
  const script = obj.script;

  if (incoming === undefined && script === undefined) {
    return NextResponse.json({ error: "O'zgarish yuborilmadi." }, { status: 400 });
  }
  if (incoming !== undefined && (!incoming || typeof incoming !== "object")) {
    return NextResponse.json({ error: "Bo'limlar noto'g'ri." }, { status: 400 });
  }
  if (script !== undefined) {
    if (script !== "latin" && script !== "cyrillic") {
      return NextResponse.json({ error: "Yozuv noto'g'ri." }, { status: 400 });
    }
    if (plan.input.language !== "uz") {
      return NextResponse.json(
        { error: "Yozuvni faqat o'zbek tilidagi hujjatda almashtirish mumkin." },
        { status: 400 }
      );
    }
  }

  const sections = { ...plan.sections };
  if (incoming) for (const key of SECTION_KEYS as readonly SectionKey[]) {
    const value = (incoming as Record<string, unknown>)[key];
    if (value === undefined) continue;
    if (typeof value !== "string") {
      return NextResponse.json({ error: `"${key}" matn emas.` }, { status: 400 });
    }
    const text = value.replace(/\r\n/g, "\n").trim();
    if (text.length > MAX_SECTION_LENGTH) {
      return NextResponse.json(
        { error: "Bo'lim matni juda uzun (20 000 belgidan oshmasin)." },
        { status: 400 }
      );
    }
    sections[key] = text;
  }

  try {
    const input =
      script === "latin" || script === "cyrillic"
        ? { ...plan.input, script: script as Script }
        : plan.input;
    const saved = await updatePlan({ ...plan, input, sections });
    return NextResponse.json({ ok: true, updatedAt: saved.updatedAt });
  } catch (error) {
    console.error("Rejani saqlashda xato:", error);
    return NextResponse.json(
      { error: "Saqlab bo'lmadi. Qayta urinib ko'ring." },
      { status: 500 }
    );
  }
}

import { NextResponse, after } from "next/server";
import { currentUser } from "@/lib/auth";
import { allow } from "@/lib/db";
import { formatMoney } from "@/lib/labels";
import {
  PayError,
  checkPayment,
  checkReady,
  confirmPayment,
  confirmReady,
  startPayment,
  startReady,
  type Product,
} from "@/lib/orders";
import { loadReady, readyAccess } from "@/lib/ready";
import { SITE_URL } from "@/lib/site";
import { loadPlan } from "@/lib/store";
import { sendFeedback, tashkentTime } from "@/lib/usage";

export const maxDuration = 180;

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Forma MM/YY beradi, ATMOS esa YYmm kutadi. Muddati o'tgan karta — null. */
function atmosExpiry(value: unknown): string | null {
  const digits = typeof value === "string" ? value.replace(/\D/g, "") : "";
  if (!/^(0[1-9]|1[0-2])\d{2}$/.test(digits)) return null;
  const yymm = digits.slice(2) + digits.slice(0, 2);
  const now = new Date();
  const current = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}`;
  return yymm >= current ? yymm : null;
}

/** POST /api/pay/start | confirm | check — { planId, product?, price?, card?, expiry?, otp? } */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ action: string }> }
) {
  const { action } = await params;
  const user = await currentUser();
  if (!user) return fail("Avval hisobingizga kiring.", 401);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const ready = body?.product === "ready" ? await loadReady(body.planId) : null;
  const plan =
    body?.product !== "ready" && typeof body?.planId === "string" ? await loadPlan(body.planId) : null;
  if (!ready && plan?.ownerId !== user.id) return fail("Hujjat topilmadi.", 404);
  const product = body?.product === "expert" ? "expert" : "doc";
  const customer = `${user.name}, +${user.phone}`;

  const notify = (paid: Product, price: number) =>
    after(() =>
      sendFeedback(
        [
          `💳 To'lov qabul qilindi · ${tashkentTime(new Date())}`,
          "",
          `Summa: ${formatMoney(price)} so'm${paid === "expert" ? " — mutaxassis tekshiruvi" : paid === "ready" ? " — tayyor reja" : ""}`,
          `Hujjat: ${(ready?.title ?? plan!.input.projectName).slice(0, 120)}`,
          `Mijoz: ${customer}`,
          ...(paid === "expert" ? ["", `Tekshirish: ${SITE_URL}/mutaxassis`] : []),
        ].join("\n")
      )
    );

  try {
    if (action === "check") {
      if (!allow(`check:${user.id}`, 30, 60 * 60 * 1000)) {
        return fail("Juda ko'p urinish. Birozdan keyin tekshiring.", 429);
      }
      const result = ready ? await checkReady(ready.id, user.id) : await checkPayment(plan!);
      for (const item of result.justPaid) notify(item.product, item.price);
      return NextResponse.json({ paid: result.paid });
    }
    if (action === "start") {
      const card = typeof body?.card === "string" ? body.card.replace(/\D/g, "") : "";
      const expiry = atmosExpiry(body?.expiry);
      if (!/^\d{16}$/.test(card)) return fail("Karta raqami 16 ta raqamdan iborat bo'lishi kerak");
      if (!expiry) return fail("Kartaning amal qilish muddatini tekshiring (oy/yil)");
      if (ready && (await readyAccess(ready)) === "hidden") return fail("Bu reja sotuvdan olingan.", 404);
      // Begona kartalarni terib ko'rishdan himoya.
      if (!allow(`pay:${user.id}`, 10, 24 * 60 * 60 * 1000)) {
        return fail("Bugungi to'lov urinishlari tugadi. Ertaga urinib ko'ring.", 429);
      }
      return NextResponse.json(
        ready
          ? await startReady(ready, user.id, body?.price, customer, card, expiry)
          : await startPayment(plan!, product, body?.price, customer, card, expiry)
      );
    }
    if (action === "confirm") {
      const otp = typeof body?.otp === "string" ? body.otp.trim() : "";
      if (!/^\d{4,8}$/.test(otp)) return fail("SMS'dagi kodni kiriting");
      const result = ready
        ? await confirmReady(ready.id, user.id, otp)
        : await confirmPayment(plan!, product, otp);
      if (result.justPaid) notify(ready ? "ready" : product, result.price);
      return NextResponse.json({ paid: result.paid });
    }
    return fail("Topilmadi", 404);
  } catch (error) {
    if (error instanceof PayError) return fail(error.message, 402);
    console.error("To'lov xatosi:", error instanceof Error ? error.message : "noma'lum");
    return fail("Kutilmagan xato. Qayta to'lashdan oldin \"Holatni tekshirish\" tugmasini bosing.", 500);
  }
}

import { NextResponse, after } from "next/server";
import { currentUser } from "@/lib/auth";
import { decideReview, resubmitReview } from "@/lib/orders";
import { SITE_URL } from "@/lib/site";
import { loadPlan } from "@/lib/store";
import { sendFeedback } from "@/lib/usage";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** POST /api/review/approved | returned | redo (mutaxassis) | resubmit (mijoz) */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ action: string }> }
) {
  const { action } = await params;
  const user = await currentUser();
  if (!user) return fail("Avval hisobingizga kiring.", 401);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const plan = typeof body?.planId === "string" ? await loadPlan(body.planId) : null;
  if (!plan) return fail("Hujjat topilmadi.", 404);

  if (action === "resubmit") {
    if (plan.ownerId !== user.id) return fail("Hujjat topilmadi.", 404);
    if (!(await resubmitReview(plan))) return fail("Hujjatni hozir qayta yuborib bo'lmaydi.");
    after(() =>
      sendFeedback(`🔎 Tuzatilgan hujjat tekshiruv kutmoqda\n${plan.input.projectName.slice(0, 120)}\n${SITE_URL}/mutaxassis`)
    );
    return NextResponse.json({ ok: true });
  }

  if (action !== "approved" && action !== "returned" && action !== "redo") return fail("Topilmadi", 404);
  if (!user.expert) return fail("Topilmadi", 404);
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 2000) : "";
  if (action !== "approved" && !note) return fail("Mijoz nimani tuzatishi kerakligini yozing.");
  const error = await decideReview(plan, action, user.name, note, body?.hash);
  return error ? fail(error, 409) : NextResponse.json({ ok: true });
}

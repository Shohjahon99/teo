import { NextResponse, after } from "next/server";
import {
  MissingApiKeyError,
  RateLimitError,
  configuredModel,
  generateSections,
  resolveProvider,
} from "@/lib/ai";
import { suggestDscrFixes } from "@/lib/advisor";
import { analyzeProject } from "@/lib/analysis";
import { addPlanToUser, claimFreePlan, currentUser, returnFreePlan } from "@/lib/auth";
import { checkBankReadiness } from "@/lib/bank-rules";
import { calculateFinancials } from "@/lib/finance";
import { documentPrice, redoPlan } from "@/lib/orders";
import { clientIp, reserveGeneration } from "@/lib/rate-limit";
import { savePlan } from "@/lib/store";
import { prices } from "@/lib/settings";
import { SITE_URL } from "@/lib/site";
import { emptyUsage, sendFeedback, sendGenerationReport } from "@/lib/usage";
import { parsePlanInput } from "@/lib/validate";

export const maxDuration = 300;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "So'rov formati noto'g'ri" },
      { status: 400 }
    );
  }

  const parsed = parsePlanInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Avval hisobingizga kiring." }, { status: 401 });
  }

  const slot = reserveGeneration(clientIp(request));
  if (!slot.ok) {
    return NextResponse.json({ error: slot.error }, { status: 429 });
  }

  const input = parsed.value;
  const financials = calculateFinancials(input);
  const analysis = analyzeProject(input, financials);
  const readiness = checkBankReadiness(input, financials);
  const fixes = suggestDscrFixes(input);

  const provider = resolveProvider();
  const usage = emptyUsage(provider, configuredModel(provider));
  const startedAt = Date.now();
  const report = (extra: {
    ok: boolean;
    plan?: Awaited<ReturnType<typeof savePlan>>;
    words?: number;
    error?: string;
  }) =>
    // Javob foydalanuvchiga ketgandan keyin yuboriladi — kutish vaqtiga ta'sir qilmaydi.
    after(() =>
      sendGenerationReport({
        ...extra,
        projectName: input.projectName,
        companyName: input.companyName,
        language: input.language,
        seconds: (Date.now() - startedAt) / 1000,
        usage,
      })
    );

  try {
    const sections = await generateSections(input, financials, analysis, usage);
    const content = { ownerId: user.id, input, financials, sections, analysis, readiness, fixes };
    const replaces = (body as { replaces?: unknown }).replaces;
    // Mutaxassis raqamlarni tuzatishni so'ragan: yangi hujjat bepul, tekshiruv unga o'tadi.
    const redone =
      typeof replaces === "string" && /^[a-f0-9-]{36}$/i.test(replaces)
        ? await redoPlan(replaces, user.id, () => savePlan({ ...content, price: 0 }))
        : null;
    let plan = redone;
    if (redone) {
      after(() =>
        sendFeedback(`🔎 Hujjat qayta yaratildi, tekshiruv kutmoqda\n${input.projectName.slice(0, 120)}\n${SITE_URL}/mutaxassis`)
      );
    }
    if (!plan) {
      // To'lov yoqilmagan paytda hamma narsa bepul — bonus sarflanmaydi.
      const price = await documentPrice();
      const free = price > 0 ? await claimFreePlan(user.phone, (await prices()).bonus) : null;
      try {
        plan = await savePlan({ ...content, price: free ? 0 : price });
      } catch (error) {
        if (free) await returnFreePlan(user.phone, free);
        throw error;
      }
    }
    await addPlanToUser(user, {
      id: plan.id,
      title: input.projectName,
      createdAt: plan.createdAt,
    });
    report({
      ok: true,
      plan,
      words: Object.values(sections).reduce(
        (sum, text) => sum + (text ? text.trim().split(/\s+/).length : 0),
        0
      ),
    });
    return NextResponse.json({ id: plan.id });
  } catch (error) {
    // Hujjat chiqmadi — urinish limitdan yechilmaydi.
    slot.release();
    report({ ok: false, error: error instanceof Error ? error.message : String(error) });
    if (error instanceof MissingApiKeyError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof RateLimitError) {
      return NextResponse.json({ error: error.message }, { status: 429 });
    }
    console.error("Generatsiya xatosi:", error);
    return NextResponse.json(
      {
        error:
          "Hujjat generatsiya qilinmadi. Qaytadan urinib ko'ring yoki server loglarini tekshiring.",
      },
      { status: 502 }
    );
  }
}

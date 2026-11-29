import { NextResponse } from "next/server";
import { MissingApiKeyError, RateLimitError, generateSections } from "@/lib/ai";
import { analyzeProject } from "@/lib/analysis";
import { checkBankReadiness } from "@/lib/bank-rules";
import { calculateFinancials } from "@/lib/finance";
import { savePlan } from "@/lib/store";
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

  const input = parsed.value;
  const financials = calculateFinancials(input);
  const analysis = analyzeProject(input, financials);
  const readiness = checkBankReadiness(input, financials);

  try {
    const sections = await generateSections(input, financials, analysis);
    const plan = await savePlan({
      input,
      financials,
      sections,
      analysis,
      readiness,
    });
    return NextResponse.json({ id: plan.id });
  } catch (error) {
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

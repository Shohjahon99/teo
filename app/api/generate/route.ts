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
import { checkBankReadiness } from "@/lib/bank-rules";
import { calculateFinancials } from "@/lib/finance";
import { savePlan } from "@/lib/store";
import { emptyUsage, sendGenerationReport } from "@/lib/usage";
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
    const plan = await savePlan({
      input,
      financials,
      sections,
      analysis,
      readiness,
      fixes,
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

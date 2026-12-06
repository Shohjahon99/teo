import { NextResponse } from "next/server";
import { LookupError, lookupCompany } from "@/lib/orginfo";

/** GET /api/company?stir=123456789 — orginfo.uz dan tashkilot rekvizitlari. */
export async function GET(request: Request) {
  const stir = new URL(request.url).searchParams.get("stir")?.trim() ?? "";
  try {
    const company = await lookupCompany(stir);
    return NextResponse.json(company);
  } catch (error) {
    if (error instanceof LookupError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("STIR qidiruv xatosi:", error);
    return NextResponse.json(
      { error: "Ma'lumotni olib bo'lmadi. Qo'lda kiriting." },
      { status: 502 }
    );
  }
}

import { fileBaseName } from "@/lib/document";
import { accessError } from "@/lib/orders";
import { loadPlan } from "@/lib/store";
import { buildXlsxBuffer } from "@/lib/xlsx-builder";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const plan = await loadPlan(id);
  if (!plan) {
    return new Response("Reja topilmadi", { status: 404 });
  }
  const denied = await accessError(plan);
  if (denied) return new Response(denied.error, { status: denied.status });

  const buffer = await buildXlsxBuffer(plan);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileBaseName(plan)}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}

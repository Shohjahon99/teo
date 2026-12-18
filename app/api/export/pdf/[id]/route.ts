import { fileBaseName } from "@/lib/document";
import { buildPdfBuffer } from "@/lib/pdf-builder";
import { accessError, planApproval } from "@/lib/orders";
import { loadPlan } from "@/lib/store";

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

  const buffer = await buildPdfBuffer(plan, await planApproval(plan));
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileBaseName(plan)}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}

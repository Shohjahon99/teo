import { buildDocxBuffer } from "@/lib/docx-builder";
import { fileBaseName } from "@/lib/document";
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

  const buffer = await buildDocxBuffer(plan);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${fileBaseName(plan)}.docx"`,
      "Cache-Control": "no-store",
    },
  });
}

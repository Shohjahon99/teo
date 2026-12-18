import { after } from "next/server";
import { allow } from "@/lib/db";
import { fileBaseName } from "@/lib/document";
import { buildDocxBuffer } from "@/lib/docx-builder";
import { buildPdfBuffer } from "@/lib/pdf-builder";
import { clientIp } from "@/lib/rate-limit";
import { loadReady, modifyReady, readyAccess } from "@/lib/ready";

const TYPES = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
};

/** GET /api/tayyor/<id>/docx | pdf */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; format: string }> }
) {
  const { id, format } = await params;
  const item = await loadReady(id);
  if (!item || (format !== "docx" && format !== "pdf")) return new Response("Reja topilmadi.", { status: 404 });
  const access = await readyAccess(item);
  if (access === "hidden") return new Response("Reja topilmadi.", { status: 404 });
  if (access === "buy") return new Response("Avval rejani sotib oling.", { status: 402 });
  // Fayl har safar yangidan yig'iladi: serverni band qilib qo'yishmasin.
  if (!allow(`ready:${clientIp(request)}`, 30, 60 * 60 * 1000)) {
    return new Response("Juda ko'p yuklab olindi. Bir soatdan keyin urinib ko'ring.", { status: 429 });
  }
  const buffer = await (format === "pdf" ? buildPdfBuffer(item.plan) : buildDocxBuffer(item.plan));
  if (item.visible) after(() => modifyReady(id, (fresh) => ({ downloads: fresh.downloads + 1 })));
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": TYPES[format],
      "Content-Disposition": `attachment; filename="${fileBaseName(item.plan)}.${format}"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

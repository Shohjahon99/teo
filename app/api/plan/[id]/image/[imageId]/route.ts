import { NextResponse } from "next/server";
import { readImage, removeImage } from "@/lib/images";
import { accessError } from "@/lib/orders";
import { loadPlan, modifyPlan } from "@/lib/store";

type Context = { params: Promise<{ id: string; imageId: string }> };

async function find({ params }: Context) {
  const { id, imageId } = await params;
  const plan = await loadPlan(id);
  if (!plan?.images?.some((image) => image.id === imageId)) {
    return { denied: { error: "Rasm topilmadi.", status: 404 } };
  }
  return { plan, imageId, denied: await accessError(plan) };
}

export async function GET(_request: Request, context: Context) {
  const { plan, imageId, denied } = await find(context);
  if (denied || !plan) return new Response(denied?.error, { status: denied?.status ?? 404 });
  try {
    return new Response(new Uint8Array(await readImage(plan.id, imageId)), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Rasm topilmadi.", { status: 404 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  const { plan, imageId, denied } = await find(context);
  if (denied || !plan) {
    return NextResponse.json({ error: denied?.error }, { status: denied?.status ?? 404 });
  }
  await modifyPlan(plan.id, (fresh) => ({
    ...fresh,
    images: fresh.images?.filter((image) => image.id !== imageId),
  }));
  await removeImage(plan.id, imageId);
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { sendFeedback, tashkentTime } from "@/lib/usage";

const KINDS: Record<string, string> = {
  suggestion: "💡 Taklif",
  bug: "🐞 Kamchilik",
  problem: "⚠️ Muammo",
};

const LIMIT = 5;
const WINDOW_MS = 10 * 60 * 1000;
const hits = new Map<string, number[]>();

/** Bir IP'dan 10 daqiqada 5 tadan ortiq xabar qabul qilinmaydi (spamdan himoya). */
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\r/g, "").trim().slice(0, max) : "";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "So'rov formati noto'g'ri" }, { status: 400 });
  }

  // Botlar uchun yashirin maydon: to'ldirilgan bo'lsa, jim qabul qilib, yubormaymiz.
  if (str(body.website, 200)) return NextResponse.json({ ok: true });

  const kind = KINDS[str(body.kind, 20)] ?? KINDS.suggestion;
  const message = str(body.message, 2000);
  const name = str(body.name, 100);
  const contact = str(body.contact, 100);
  const page = str(body.page, 200);

  if (message.length < 5) {
    return NextResponse.json({ error: "Xabar juda qisqa" }, { status: 400 });
  }

  const ip =
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: "Juda ko'p xabar yuborildi. Birozdan keyin urinib ko'ring." },
      { status: 429 }
    );
  }

  const text = [
    `${kind} · ${tashkentTime(new Date())}`,
    "",
    message,
    "",
    name ? `👤 ${name}` : "",
    contact ? `📞 ${contact}` : "",
    page ? `🔗 Sahifa: ${page}` : "",
  ]
    .filter((line, i, arr) => line !== "" || (i > 0 && arr[i - 1] !== ""))
    .join("\n")
    .trim();

  const ok = await sendFeedback(text);
  if (!ok) {
    return NextResponse.json(
      { error: "Xabar yuborilmadi. Iltimos, telefon orqali bog'laning." },
      { status: 502 }
    );
  }
  return NextResponse.json({ ok: true });
}

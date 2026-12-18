import { NextResponse } from "next/server";
import { checkLogin, endSession, normalizePhone, registerUser, startSession } from "@/lib/auth";
import { allow } from "@/lib/db";
import { clientIp } from "@/lib/rate-limit";
import { CONTACT_PHONE } from "@/lib/site";

const HOUR = 60 * 60 * 1000;
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** POST /api/auth/register | login | logout */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ action: string }> }
) {
  const { action } = await params;
  if (action === "logout") {
    await endSession();
    return NextResponse.json({ ok: true });
  }
  if (action !== "register" && action !== "login") return fail("Topilmadi", 404);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const phone = normalizePhone(body?.phone);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!phone) return fail("Telefon raqamini to'liq kiriting: +998 90 123 45 67");
  if (password.length < 8 || password.length > 200) {
    return fail("Parol kamida 8 ta belgidan iborat bo'lsin");
  }

  const ip = clientIp(request) ?? "noma'lum";
  const tooMany = "Juda ko'p urinish. Bir soatdan keyin qayta urinib ko'ring.";

  if (action === "login") {
    if (!allow(`login:${ip}`, 30, HOUR) || !allow(`login:${phone}`, 10, HOUR)) {
      return fail(tooMany, 429);
    }
    const user = await checkLogin(phone, password);
    if (!user) return fail("Telefon yoki parol noto'g'ri", 401);
    if (user.blocked) return fail(`Hisob bloklangan. Savol bo'lsa: ${CONTACT_PHONE}`, 403);
    await startSession(user);
    return NextResponse.json({ ok: true });
  }

  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 100) : "";
  if (name.length < 2) return fail("Ismingizni kiriting");
  if (body?.terms !== true) return fail("Davom etish uchun oferta shartlariga rozilik bering");
  if (!allow(`register:${ip}`, 10, HOUR)) return fail(tooMany, 429);
  const user = await registerUser(phone, name, password);
  if (!user) return fail("Bu raqam ro'yxatdan o'tgan. \"Kirish\" bo'limidan foydalaning.", 409);
  await startSession(user);
  return NextResponse.json({ ok: true });
}

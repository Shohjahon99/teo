import { NextResponse, after } from "next/server";
import { allUsers } from "@/lib/admin";
import { keysError } from "@/lib/atmos";
import {
  createAdminCode,
  currentAdmin,
  currentUser,
  modifyUser,
  resetPassword,
  verifyAdminCode,
} from "@/lib/auth";
import { allow, audit, deleteRecord } from "@/lib/db";
import { formatMoney } from "@/lib/labels";
import { PayError, allOrders, grantReady, openManually, readyOrders } from "@/lib/orders";
import { PAY_FIELDS, parsePayment, paySwitch, payValue, savePayment, type PayField } from "@/lib/pay-settings";
import { addReady, loadReady, modifyReady, refreshReady } from "@/lib/ready";
import { MAX_PRICE, MIN_PRICE, parsePrices, prices, savePrices } from "@/lib/settings";
import { loadPlan } from "@/lib/store";
import { sendFeedback } from "@/lib/usage";

const HOUR = 60 * 60 * 1000;
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
const done = (extra: object = {}) => NextResponse.json({ ok: true, ...extra });

/** POST /api/admin/code | verify | prices | payment | user | plan | ready */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ action: string }> }
) {
  const { action } = await params;
  const user = await currentUser();
  if (!user?.admin) return fail("Topilmadi", 404);
  const body = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;

  if (action === "code") {
    if (!allow(`admin-code:${user.id}`, 5, HOUR)) return fail("Juda ko'p so'rov. Bir soatdan keyin urining.", 429);
    const code = await createAdminCode();
    const sent =
      code !== null &&
      (await sendFeedback(
        `🔐 TEO AI admin panel kodi: ${code}\n5 daqiqa amal qiladi. Hech kimga bermang.\nSo'ramagan bo'lsangiz, parolingizni kimdir biladi: uni almashtiring.`
      ));
    return sent ? done() : fail("Kod Telegram'ga yuborilmadi. Server sozlamasini tekshiring.", 503);
  }
  if (action === "verify") {
    const code = typeof body.code === "string" ? body.code.replace(/\D/g, "") : "";
    if (code.length !== 6 || !(await verifyAdminCode(code))) {
      return fail("Kod noto'g'ri yoki eskirgan.", 401);
    }
    await audit(user.name, "Admin panelga kirdi");
    return done();
  }

  const admin = await currentAdmin();
  if (!admin) return fail("Admin kirish muddati tugagan. Sahifani yangilang.", 401);

  if (action === "prices") {
    const next = parsePrices(body);
    if (typeof next === "string") return fail(next);
    const old = await prices();
    await savePrices(next);
    const show = (p: typeof next) =>
      `hujjat ${formatMoney(p.doc)} (${formatMoney(p.docOld)}), mutaxassis ${formatMoney(p.expert)} (${formatMoney(p.expertOld)}), bonus ${p.bonus ? "yoqilgan" : "o'chiq"}`;
    await audit(admin.name, `Narx: ${show(old)} → ${show(next)}`);
    return done();
  }

  if (action === "payment") {
    if (!allow(`admin-payment:${admin.id}`, 30, HOUR)) return fail("Juda ko'p urinish. Bir soatdan keyin urining.", 429);
    const values = parsePayment(body);
    if (typeof values === "string") return fail(values);
    const { ATMOS_CONSUMER_KEY: key, ATMOS_CONSUMER_SECRET: secret } = values;
    const test = body.op === "test";
    const on = body.on === true;
    if (test || on) {
      if (!key || !secret) return fail("Consumer Key va Consumer Secret'ni kiriting.");
      if (on && !test && !values.ATMOS_STORE_ID) return fail("Store ID'ni kiriting.");
      if (on && !test && !values.LEGAL_STIR) return fail("STIR'ni kiriting: u ofertada ko'rsatilishi shart.");
      const error = await keysError(key, secret);
      if (error) return fail(error);
      if (test) return done();
    }
    const changed = (Object.keys(PAY_FIELDS) as PayField[]).filter((name) => (values[name] ?? "") !== payValue(name));
    // Eski do'kondagi noma'lum to'lovni yangi kalit bilan aniqlab bo'lmaydi.
    const store: PayField[] = ["ATMOS_CONSUMER_KEY", "ATMOS_CONSUMER_SECRET", "ATMOS_STORE_ID"];
    if (changed.some((name) => store.includes(name)) && (await allOrders()).some((order) => !order.paidAt)) {
      return fail("Natijasi noma'lum to'lov bor. Avval uni \"To'lovlar\" bo'limida aniqlang, keyin kalitni almashtiring.", 409);
    }
    const before = paySwitch();
    await savePayment({ on, values });
    const text = [
      on === before ? "" : on ? "yoqildi" : "o'chirildi",
      changed.length ? `o'zgardi: ${changed.map((name) => PAY_FIELDS[name].label).join(", ")}` : "",
    ].filter(Boolean).join("; ") || "qayta saqlandi";
    await audit(admin.name, `To'lov sozlamalari: ${text}`);
    // Pul boshqa hisobga burilmasin: har o'zgarish Telegram'ga ham boradi.
    after(() => sendFeedback(`⚙️ TEO AI to'lov sozlamalari: ${text}\nKim: ${admin.name}\nBu siz bo'lmasangiz, darhol parolni almashtiring va ATMOS'ga xabar bering.`));
    return done();
  }

  if (action === "user") {
    const phone = typeof body.phone === "string" && /^998\d{9}$/.test(body.phone) ? body.phone : null;
    const target = phone ? (await allUsers()).find((item) => item.phone === phone) : undefined;
    if (!phone || !target) return fail("Foydalanuvchi topilmadi.", 404);
    const log = (text: string) => audit(admin.name, `+${phone}: ${text}`);
    const risky = body.change === "password" || body.change === "block";
    if (risky && target.admin) return fail("Admin hisobida bu amal faqat serverda bajariladi.", 403);

    switch (body.change) {
      case "name": {
        const name = typeof body.name === "string" ? body.name.replace(/\s+/g, " ").trim().slice(0, 100) : "";
        if (name.length < 2) return fail("Ismni kiriting.");
        await modifyUser(phone, (u) => ({ ...u, name }));
        await log(`ism o'zgardi: ${target.name} → ${name}`);
        return done();
      }
      case "password": {
        const password = await resetPassword(phone);
        await log("vaqtinchalik parol berildi");
        return done({ password });
      }
      case "block": {
        const next = await modifyUser(phone, (u) => ({ ...u, blocked: !u.blocked }));
        await log(next?.blocked ? "bloklandi" : "blokdan chiqarildi");
        return done();
      }
      case "credit": {
        const next = await modifyUser(phone, (u) => ({ ...u, credits: Math.min(100, (u.credits ?? 0) + 1) }));
        await log(`bepul hujjat qo'shildi (jami ${next?.credits})`);
        return done();
      }
      case "expert": {
        const next = await modifyUser(phone, (u) => ({ ...u, expert: !u.expert }));
        await log(`mutaxassis huquqi ${next?.expert ? "berildi" : "olindi"}`);
        return done();
      }
    }
    return fail("Noma'lum amal.");
  }

  if (action === "plan") {
    const product = body.product === "expert" ? "expert" : body.product === "doc" ? "doc" : null;
    const plan = typeof body.planId === "string" ? await loadPlan(body.planId) : null;
    if (!plan || !product) return fail("Hujjat topilmadi.", 404);
    const owner = (await allUsers()).find((item) => item.id === plan.ownerId);
    try {
      const error = await openManually(plan, product, owner ? `${owner.name}, +${owner.phone}` : "noma'lum");
      if (error) return fail(error, 409);
    } catch (error) {
      if (error instanceof PayError) return fail(error.message, 409);
      throw error;
    }
    await audit(
      admin.name,
      `${product === "doc" ? "Hujjat qo'lda ochildi" : "Mutaxassis tekshiruviga qo'lda qo'shildi"}: ${plan.input.projectName.slice(0, 100)} (${plan.id})`
    );
    return done();
  }

  if (action === "ready") {
    const log = (text: string) => audit(admin.name, `Tayyor reja: ${text}`);
    if (body.op === "add") {
      const plan = typeof body.planId === "string" ? await loadPlan(body.planId) : null;
      // Maxfiylik siyosati: mijoz hujjatini e'lon qilib bo'lmaydi.
      if (!plan || plan.ownerId !== admin.id) return fail("Faqat o'zingiz yaratgan hujjatni qo'sha olasiz.", 403);
      const item = await addReady(plan);
      await log(`"${item.title}" qo'shildi (yashirin)`);
      return done({ id: item.id });
    }
    const item = await loadReady(body.id);
    if (!item) return fail("Reja topilmadi.", 404);
    switch (body.op) {
      case "save": {
        const line = (value: unknown, max: number) =>
          typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
        const title = line(body.title, 100);
        const text = line(body.text, 200);
        const price = typeof body.price === "number" && Number.isInteger(body.price) ? body.price : NaN;
        if (title.length < 3) return fail("Nomini yozing.");
        if (!(price === 0 || (price >= MIN_PRICE && price <= MAX_PRICE))) {
          return fail("Narx 1 000 dan 10 000 000 so'mgacha bo'lsin.");
        }
        await modifyReady(item.id, { title, text, price });
        await log(`"${title}" saqlandi, ${price ? `${formatMoney(price)} so'm` : "bepul"}`);
        return done();
      }
      case "visible": {
        const next = await modifyReady(item.id, (fresh) => ({ visible: !fresh.visible }));
        await log(`"${item.title}" ${next?.visible ? "saytga chiqarildi" : "saytdan olindi"}`);
        return done();
      }
      case "refresh": {
        const plan = await loadPlan(item.plan.id);
        if (!plan || plan.ownerId !== admin.id) return fail("Asl hujjat topilmadi.", 404);
        await refreshReady(item.id, plan);
        await log(`"${item.title}" asl hujjatdan yangilandi (yashirin)`);
        return done();
      }
      case "grant": {
        const digits = typeof body.phone === "string" ? body.phone.replace(/\D/g, "") : "";
        const phone = digits.length === 9 ? `998${digits}` : digits;
        const buyer = (await allUsers()).find((user) => user.phone === phone);
        if (!buyer) return fail("Bu raqam ro'yxatdan o'tmagan.", 404);
        try {
          const error = await grantReady(item.id, buyer.id, `${buyer.name}, +${buyer.phone}`);
          if (error) return fail(error, 409);
        } catch (error) {
          if (error instanceof PayError) return fail(error.message, 409);
          throw error;
        }
        await log(`"${item.title}" qo'lda ochildi: +${buyer.phone}`);
        return done();
      }
      case "delete": {
        const open = (await readyOrders(item.id)).some(
          (order) => order.paidAt || order.attempts.some((a) => a.status === "unknown" || a.status === "otp")
        );
        if (open) return fail("Xaridori bor rejani o'chirib bo'lmaydi. Uni saytdan olib qo'ying.", 409);
        await deleteRecord("ready", item.id);
        await log(`"${item.title}" o'chirildi`);
        return done();
      }
    }
    return fail("Noma'lum amal.");
  }
  return fail("Topilmadi", 404);
}

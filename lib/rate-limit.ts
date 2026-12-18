/**
 * Generatsiya limiti: AI chaqiruvi pullik, shuning uchun bitta IP va butun sayt
 * bo'yicha kunlik chegara qo'yiladi. Hisob xotirada turadi — bitta serverli
 * (VPS) joylashuvga mos; server qayta ishga tushsa, nolga qaytadi.
 */
const DAY = 24 * 60 * 60 * 1000;

function envLimit(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

const hits = new Map<string, number[]>();

function recent(key: string, now: number): number[] {
  const list = (hits.get(key) ?? []).filter((time) => now - time < DAY);
  if (list.length) hits.set(key, list);
  else hits.delete(key);
  return list;
}

/**
 * Mijoz IP manzili. Ro'yxatning oxirgi qismini o'zimizning proksi (nginx)
 * yozadi; boshidagilarni mijoz soxtalashtirishi mumkin.
 */
export function clientIp(request: Request): string | null {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  return request.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || null;
}

export type Reservation = { ok: true; release: () => void } | { ok: false; error: string };

/** Bitta urinishni band qiladi; hujjat chiqmasa `release()` uni qaytaradi. */
export function reserveGeneration(ip: string | null, now = Date.now()): Reservation {
  for (const key of [...hits.keys()]) recent(key, now);

  if (recent("*", now).length >= envLimit("GENERATE_LIMIT_TOTAL", 300)) {
    return { ok: false, error: "Bugun juda ko'p hujjat tayyorlandi. Iltimos, ertaga urinib ko'ring." };
  }
  // IP aniqlanmasa, hammani bitta hisobga qo'shmaymiz: faqat umumiy limit ishlaydi.
  if (ip && recent(ip, now).length >= envLimit("GENERATE_LIMIT_PER_IP", 10)) {
    return {
      ok: false,
      error: "Bir kunlik hujjat limiti tugadi. 24 soatdan keyin yana urinib ko'ring.",
    };
  }

  const keys = ip ? ["*", ip] : ["*"];
  for (const key of keys) hits.set(key, [...(hits.get(key) ?? []), now]);

  let released = false;
  return {
    ok: true,
    release() {
      if (released) return;
      released = true;
      for (const key of keys) {
        const list = hits.get(key);
        const index = list ? list.lastIndexOf(now) : -1;
        if (list && index >= 0) list.splice(index, 1);
      }
    },
  };
}

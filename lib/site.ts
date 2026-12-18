/** Sayt bo'yicha umumiy ma'lumotlar: bitta joydan o'zgartiriladi. */
export const SITE_URL = (process.env.SITE_URL?.trim() || "https://teoai.uz").replace(/\/$/, "");
export const CONTACT_PHONE = "+998 99 425 25 99";

/** Boshlang'ich narxlar (admin panelda o'zgartirilsa, o'sha amal qiladi), so'm: `old` — chegirmasiz, `now` — amaldagi. */
export const DOC_PRICE = { old: 99_000, now: 49_000 };
export const EXPERT_PRICE = { old: 499_000, now: 299_000 };
/** Mutaxassis necha ish kunida javob beradi (narxlar va ofertada ko'rinadi). */
export const REVIEW_DAYS = 3;

export const FAQ: { q: string; a: string }[] = [
  {
    q: "Narxi qancha?",
    a: "Amaldagi narxlar va bonus \"Narxlar\" sahifasida ko'rsatilgan. Obuna yo'q, har bir hujjatga bir marta to'lanadi.",
  },
  {
    q: "Mutaxassis nimani tekshiradi?",
    a: "Matn, raqamlarning mantiqiyligi va bank talablariga mosligini. Kamchilik bo'lsa izoh yozadi, tuzatganingizdan keyin qayta ko'radi. Tasdiq bank kredit berishini kafolatlamaydi.",
  },
  {
    q: "Bank bu hujjatni qabul qiladimi?",
    a: "Hujjat banklar odatda so'raydigan bo'limlar va ko'rsatkichlar bo'yicha tuziladi. Lekin har bir bankning o'z talabi bor, yakuniy qarorni ham bank chiqaradi. Topshirishdan oldin bankingizdan maxsus shakl bor-yo'qligini so'rang.",
  },
  {
    q: "Raqamlarni sun'iy intellekt o'ylab topadimi?",
    a: "Yo'q. NPV, IRR, DSCR, soliq va kredit jadvali siz kiritgan ma'lumotdan formulalar bilan hisoblanadi. Sun'iy intellekt faqat shu raqamlar atrofidagi matnni yozadi.",
  },
  {
    q: "Aniq raqamlarim yo'q bo'lsa-chi?",
    a: "Katalogdan sohangizga yaqin namunani oching va undagi taxminiy raqamlarni o'zingizniki bilan almashtiring. Bankka faqat tekshirilgan raqamlarni topshiring.",
  },
  {
    q: "Tayyor hujjatni o'zgartirsa bo'ladimi?",
    a: "Ha. Matnni saytning o'zida yoki yuklab olingan Word faylida tahrirlaysiz. O'zbekcha hujjatni lotindan kirillga bir tugma bilan o'tkazish mumkin.",
  },
  {
    q: "Kimlar foydalana oladi?",
    a: "MChJ va boshqa tashkilotlar, yakka tartibdagi tadbirkorlar (YTT) hamda jismoniy shaxslar. Har biri uchun hujjat matni va soliq rejimi alohida.",
  },
  {
    q: "Hujjatga keyin qaytsam bo'ladimi?",
    a: "Ha, tayyor hujjatlar kabinetingizda saqlanadi. Telefon raqami va parol bilan kirasiz, hujjatlaringizni boshqa foydalanuvchilar ko'ra olmaydi.",
  },
];

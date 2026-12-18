import { connection } from "next/server";
import LegalPage, { type LegalSection } from "@/components/LegalPage";
import { LEGAL_NAME } from "@/lib/legal";
import { CONTACT_PHONE, REVIEW_DAYS } from "@/lib/site";

export const metadata = {
  title: "Ommaviy oferta — TEO AI",
  description: "teoai.uz saytida biznes-reja hujjatini tayyorlash xizmati shartlari.",
  alternates: { canonical: "/oferta" },
};
export const instant = false;

const SECTIONS: LegalSection[] = [
  ["Umumiy qoidalar", [
    "Ushbu hujjat O'zbekiston Respublikasi Fuqarolik kodeksiga muvofiq ommaviy oferta, ya'ni har qanday shaxsga shartnoma tuzish taklifi hisoblanadi.",
    "Saytda ro'yxatdan o'tishda rozilik belgisini qo'yish yoki xizmat uchun to'lash ofertani to'liq qabul qilish (aksept) hisoblanadi. Shu paytdan boshlab Ijrochi va Buyurtmachi o'rtasida shartnoma tuzilgan bo'ladi.",
  ]],
  ["Xizmat mazmuni", [
    "Ijrochi Buyurtmachi kiritgan ma'lumotlar asosida biznes-reja (texnik-iqtisodiy asoslash) hujjatini avtomatik tayyorlaydi va uni saytda ko'rish, tahrirlash hamda Word, PDF, Excel ko'rinishida yuklab olish imkonini beradi.",
    "Moliyaviy ko'rsatkichlar formulalar bilan hisoblanadi, hujjat matni sun'iy intellekt yordamida yoziladi.",
    "Saytdagi tayyor biznes-rejalar namunaviy raqamlar bilan tuzilgan. Buyurtmachi ularni o'z ma'lumotlari bilan to'ldiradi. Pullik tayyor reja bitta Buyurtmachining o'z loyihasi uchun beriladi, uni qayta sotish yoki saytlarda tarqatish mumkin emas.",
    "Xizmat Buyurtmachiga hujjatning to'liq ko'rinishi va yuklab olish imkoni ochilgan paytda ko'rsatilgan hisoblanadi.",
  ]],
  ["Narx va to'lov", [
    "Amaldagi narx saytning \"Narxlar\" sahifasida va to'lovdan oldin hujjat sahifasida ko'rsatiladi. Narx o'zgarsa, u oldin tayyorlangan hujjatlarga ta'sir qilmaydi.",
    "To'lov Uzcard va Humo kartalaridan ATMOS to'lov tizimi orqali, SMS-kod bilan tasdiqlab amalga oshiriladi. Ijrochi karta ma'lumotlarini saqlamaydi.",
    "To'lov har bir hujjat uchun bir marta olinadi. Avtomatik takroriy yechib olish yo'q.",
  ]],
  ["Bepul hujjat va mutaxassis tekshiruvi", [
    "\"Narxlar\" sahifasida bonus e'lon qilingan davrda har bir foydalanuvchiga bitta hujjat bepul beriladi. Bir shaxs bonusdan qayta foydalanish uchun bir nechta hisob ochmaydi.",
    `Mutaxassis tekshiruvida Ijrochi hujjat matni va ko'rsatkichlarini ko'rib chiqadi va to'lovdan keyin ${REVIEW_DAYS} ish kuni ichida izoh yozadi yoki hujjatni tasdiqlaydi.`,
    "Kamchilik topilsa, Buyurtmachi hujjatni tuzatib, qo'shimcha to'lovsiz qayta yuboradi. Kiritilgan raqamlarni o'zgartirish kerak bo'lsa, hujjat bepul qayta yaratiladi.",
    "Tasdiq hujjatning aynan tekshirilgan holatiga tegishli. Keyin o'zgartirilsa, tasdiq kuchini yo'qotadi.",
    "Tasdiq Ijrochi mutaxassisining fikri bo'lib, auditorlik xulosasi yoki baholash hisoboti emas va bankning kredit berishini kafolatlamaydi.",
    "Tekshiruv boshlanmasdan oldin Buyurtmachi undan voz kechsa, tekshiruv uchun to'langan summa to'liq qaytariladi.",
  ]],
  ["Pulni qaytarish", [
    "To'lov o'tgan, lekin hujjat ochilmagan yoki texnik nosozlik sababli yuklab olinmagan bo'lsa, Ijrochi kamchilikni tuzatadi. Tuzatishning imkoni bo'lmasa, to'langan summa to'liq qaytariladi.",
    "Bitta hujjat uchun xato bilan ikki marta to'langan bo'lsa, ortiqcha summa to'liq qaytariladi.",
    `Qaytarish uchun ${CONTACT_PHONE} raqamiga murojaat qilinadi. Murojaat 3 ish kunida ko'rib chiqiladi, pul to'lov qilingan kartaga qaytariladi. Pulning kartaga tushish muddati bankka bog'liq.`,
    "Hujjat to'liq ochilgandan keyin bankning kredit berishni rad etishi yoki Buyurtmachi kiritgan ma'lumotlardagi xato pulni qaytarishga o'z-o'zidan asos bo'lmaydi. Bu band iste'molchining qonunda belgilangan huquqlarini cheklamaydi.",
  ]],
  ["Tomonlarning majburiyatlari", [
    "Buyurtmachi to'g'ri ma'lumot kiritadi, parolini begonalarga bermaydi va tayyor hujjatni bankka topshirishdan oldin tekshirib chiqadi.",
    "Buyurtmachi boshqa shaxsning ma'lumotini kiritsa, bunga uning roziligi borligini ta'minlaydi.",
    "Ijrochi sayt ishlashini ta'minlaydi, ma'lumotlarni maxfiylik siyosatiga muvofiq himoya qiladi va murojaatlarga javob beradi.",
  ]],
  ["Javobgarlik", [
    "Buyurtmachi yuklagan rasmlarga huquqi borligi uchun o'zi javob beradi. Sun'iy intellekt yaratgan rasm illyustratsiya bo'lib, hujjatda shunday belgilanadi.",
    "Hujjat Buyurtmachi kiritgan ma'lumotlarga asoslanadi. Ijrochi bank kredit ajratishini yoki loyiha rejalashtirilgan foyda keltirishini kafolatlamaydi.",
    "Xizmat moliyaviy, soliq yoki yuridik maslahat hisoblanmaydi.",
    "Tomonlar majburiyatlarini bajarmaganlik uchun O'zbekiston Respublikasi qonunchiligiga muvofiq javob beradi.",
  ]],
  ["Nizolar va o'zgarishlar", [
    "Nizolar avval muzokara yo'li bilan hal qilinadi. Kelishuvga erishilmasa, nizo O'zbekiston Respublikasi qonunchiligiga muvofiq sudda ko'riladi.",
    "Ijrochi oferta matnini o'zgartirishi mumkin. Yangi matn saytda e'lon qilingandan keyin kuchga kiradi va oldin to'langan buyurtmalarga qo'llanmaydi.",
  ]],
];

export default async function OfferPage() {
  await connection();
  return (
    <LegalPage
      title="Ommaviy oferta"
      intro={`${LEGAL_NAME()} (keyingi o'rinlarda Ijrochi) teoai.uz sayti orqali biznes-reja hujjatini tayyorlash xizmatini quyidagi shartlarda taklif qiladi. Xizmatdan foydalanuvchi shaxs Buyurtmachi deb yuritiladi.`}
      sections={SECTIONS}
    />
  );
}

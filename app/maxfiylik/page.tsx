import { connection } from "next/server";
import LegalPage, { type LegalSection } from "@/components/LegalPage";
import { LEGAL_NAME } from "@/lib/legal";
import { CONTACT_PHONE } from "@/lib/site";

export const metadata = {
  title: "Maxfiylik siyosati — TEO AI",
  description: "teoai.uz qanday ma'lumotlarni yig'adi, qayerda saqlaydi va kimga uzatadi.",
  alternates: { canonical: "/maxfiylik" },
};
export const instant = false;

const SECTIONS: LegalSection[] = [
  ["Qanday ma'lumotlar yig'iladi", [
    "Hisob uchun: ism, telefon raqami va parol. Parol ochiq ko'rinishda emas, qayta tiklab bo'lmaydigan xesh ko'rinishida saqlanadi.",
    "Hujjat uchun: siz formaga kiritgan ma'lumotlar, jumladan tashkilot nomi yoki F.I.Sh., STIR, rahbar va ta'sischilar, bank rekvizitlari, loyiha va moliyaviy ko'rsatkichlar.",
    "Rasmlar: siz hujjatga yuklagan suratlar. Suratdagi joylashuv va qurilma haqidagi yashirin ma'lumot o'chirib saqlanadi.",
    "To'lov uchun: summa, sana va tranzaksiya raqami. Karta raqami, amal qilish muddati va SMS-kod ATMOS tizimiga uzatiladi, saytda saqlanmaydi.",
    "Texnik ma'lumotlar: IP manzil va so'rov vaqti, xavfsizlik va limitlar uchun.",
  ]],
  ["Nima uchun ishlatiladi", [
    "Hujjatni tayyorlash va sizga ko'rsatish, hisobingizga kirish, to'lovni qabul qilish, murojaatlarga javob berish va xizmat sifatini nazorat qilish uchun.",
    "Ma'lumotlar reklama uchun sotilmaydi.",
  ]],
  ["Kimga uzatiladi", [
    "Sun'iy intellekt xizmati (DeepSeek): hujjat matnini yozish uchun formadagi ma'lumotlar, jumladan tashkilot yoki tashabbuskor nomi, STIR, rahbar va ta'sischilar uzatiladi. Bu xizmat serverlari xorijda joylashgan.",
    "Rasm yaratish xizmati (OpenAI): AI rasm so'rasangiz, faqat mahsulot va soha nomi uzatiladi. Yuklagan suratlaringiz uzatilmaydi.",
    "Mutaxassis: tekshiruv buyurtma qilsangiz, Ijrochi mutaxassisi shu hujjatni, ismingiz va telefon raqamingizni ko'radi.",
    "Ijrochi ma'muri: xizmat ko'rsatish va murojaatlarni hal qilish uchun hisob, hujjat va to'lov yozuvlarini ko'ra oladi.",
    "Telegram: tayyor hujjat nusxasi, undagi tashabbuskor ma'lumotlari va to'lov haqidagi xabar Ijrochining xizmat chatiga yuboriladi.",
    "ATMOS: to'lovni amalga oshirish uchun karta ma'lumotlari va summa.",
    "Davlat organlariga: faqat qonunchilikda belgilangan hollarda.",
  ]],
  ["Qayerda va qancha saqlanadi", [
    "Hisob va hujjatlar Ijrochi ijaraga olgan serverda (Germaniya) saqlanadi.",
    "Ular hisobingiz amal qilguncha yoki siz o'chirishni so'raguningizcha saqlanadi. To'lov yozuvlari qonunchilik talab qilgan muddatgacha saqlanadi.",
  ]],
  ["Sizning huquqlaringiz", [
    `Ma'lumotlaringizni bilish, tuzatish yoki o'chirishni so'rash va rozilikni qaytarib olish huquqingiz bor. Buning uchun ${CONTACT_PHONE} raqamiga murojaat qiling.`,
    "Rozilik qaytarib olinsa, hisob va hujjatlar o'chiriladi va xizmatdan foydalanish to'xtaydi.",
  ]],
  ["Cookie", [
    "Sayt faqat hisobingizga kirish holatini eslab qolish uchun zarur bo'lgan bitta cookie ishlatadi. Reklama cookie'lari yo'q.",
  ]],
];

export default async function PrivacyPage() {
  await connection();
  return (
    <LegalPage
      title="Maxfiylik siyosati"
      intro={`Ushbu siyosat ${LEGAL_NAME()} teoai.uz saytida foydalanuvchilarning shaxsiy ma'lumotlarini qanday qayta ishlashini tushuntiradi.`}
      sections={SECTIONS}
    />
  );
}

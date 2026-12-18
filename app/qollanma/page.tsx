import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { SITE_URL } from "@/lib/site";

const TITLE = "Biznes-reja qanday tuziladi: bosqichma-bosqich qo'llanma";
const DESCRIPTION =
  "Bank krediti uchun biznes-reja tuzish: tarkibi, TEO bilan farqi, NPV, IRR va DSCR nimani bildiradi, ko'p uchraydigan xatolar.";

export const metadata = {
  title: `${TITLE} | TEO AI`,
  description: DESCRIPTION,
  alternates: { canonical: "/qollanma" },
};

const PARTS = [
  ["Loyiha rezyumesi", "Nima qilinadi, qancha pul kerak, qachon qaytadi. Oxirida yoziladi, lekin birinchi o'qiladi."],
  ["Tashabbuskor haqida", "Tashkilot yoki tadbirkor, tajribasi, hozirgi faoliyati."],
  ["Mahsulot va xizmat", "Nima sotiladi, qaysi birlikda, narxi qancha, boshqalardan farqi."],
  ["Bozor tahlili", "Xaridorlar kim, ular hozir kimdan sotib oladi, raqobatchilar narxi."],
  ["Marketing rejasi", "Xaridor siz haqingizda qanday biladi va qayerdan sotib oladi."],
  ["Ishlab chiqarish rejasi", "Joy, uskuna, xomashyo, ish jarayoni."],
  ["Tashkiliy reja", "Nechta xodim, qaysi lavozim, qancha ish haqi."],
  ["Investitsiya rejasi", "Har bir xarajat alohida: uskuna, ta'mir, aylanma mablag'. Qancha o'zingizdan, qancha kredit."],
  ["Moliyaviy reja", "Yillar bo'yicha tushum, xarajat, soliq, foyda va kredit to'lovi."],
  ["Xavflar", "Nima noto'g'ri ketishi mumkin va unda nima qilasiz."],
];

const STEPS = [
  ["Narx va hajmni aniqlang", "Bitta mahsulotni qanchaga sotasiz va yiliga nechta sotasiz. Hajmni ikki tomondan tekshiring: uskuna shuncha chiqara oladimi va shuncha xaridor bormi."],
  ["Xarajatni ikkiga ajrating", "O'zgaruvchan xarajat har bir dona bilan oshadi: xomashyo, qadoq. Doimiy xarajat sotuvga bog'liq emas: ijara, ish haqi, internet."],
  ["Investitsiya ro'yxatini tuzing", "Yetkazib beruvchilardan narx taklifini oling. Aylanma mablag'ni unutmang: birinchi tushum kelguncha xomashyo va ish haqiga pul kerak."],
  ["Kreditni hisoblang", "Summa, foiz, muddat va imtiyozli davrni kiriting. Oylik to'lov oylik sof tushumdan sezilarli kichik bo'lishi kerak."],
  ["Ko'rsatkichlarni tekshiring", "NPV, qoplanish muddati va DSCR yomon chiqsa, matnni emas, loyihaning o'zini o'zgartiring: xarajatni kamaytiring yoki muddatni uzaytiring."],
  ["Matnni yozing", "Matndagi har bir raqam jadvaldagi bilan bir xil bo'lsin. Umumiy gaplar o'rniga aniq dalil keltiring."],
];

const TERMS = [
  ["NPV", "Sof joriy qiymat", "Loyihaning kelajakdagi puli bugungi qiymatda investitsiyadan qancha ko'p. Noldan katta bo'lsa, loyiha qiymat yaratadi."],
  ["IRR", "Ichki rentabellik darajasi", "NPV nolga teng bo'ladigan yillik foiz. U loyihaga qo'yilgan pulning narxidan yuqori bo'lishi kerak."],
  ["DSCR", "Qarzni qoplash koeffitsienti", "Kredit to'lashga qolgan pul kredit to'loviga bo'linadi. 1 dan past bo'lsa, pul kredit to'lashga yetmaydi."],
  ["Qoplanish muddati", "Payback", "Qo'yilgan pul necha yilda qaytishi."],
  ["Zararsizlik nuqtasi", "Break-even", "Zarar ko'rmaslik uchun kamida qancha sotish kerakligi: doimiy xarajatni bitta mahsulotdan qoladigan farqqa bo'lasiz."],
];

const MISTAKES = [
  "Matnda bir raqam, jadvalda boshqa raqam yozilgan.",
  "Sotuv birinchi oydanoq to'liq quvvatda deb olingan.",
  "Aylanma mablag' investitsiyaga kiritilmagan.",
  "Soliq va ijtimoiy to'lovlar xarajatda yo'q.",
  "Raqobatchi yo'q deb yozilgan.",
  "Namuna raqamlari o'zgartirilmasdan topshirilgan.",
];

export default function GuidePage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-12 leading-relaxed">
      <JsonLd
        data={{
          "@type": "Article",
          headline: TITLE,
          description: DESCRIPTION,
          inLanguage: "uz",
          mainEntityOfPage: `${SITE_URL}/qollanma`,
          image: `${SITE_URL}/opengraph-image`,
          author: { "@type": "Organization", name: "TEO AI", url: SITE_URL },
        }}
      />
      <h1 className="text-3xl font-bold leading-tight tracking-tight">{TITLE}</h1>
      <p className="mt-4 text-muted">
        Biznes-reja loyihangiz qancha pul talab qilishini, qancha foyda keltirishini va kredit
        qanday qaytarilishini ko&apos;rsatadi. Quyida uni noldan tuzish tartibi.
      </p>

      <h2 className="mt-10 text-xl font-bold">Biznes-reja va TEO: farqi nimada</h2>
      <p className="mt-3">
        Biznes-reja butun biznesni tushuntiradi: mahsulot, bozor, jamoa, pul. TEO, ya&apos;ni
        texnik-iqtisodiy asoslash, asosan bitta savolga javob beradi: shu loyihaga pul qo&apos;yish
        o&apos;zini oqlaydimi. Amalda kredit hujjatida ikkalasi ko&apos;pincha birlashtiriladi.
        Bankingiz qaysi shaklni so&apos;rashini oldindan aniqlang.
      </p>

      <h2 className="mt-10 text-xl font-bold">Biznes-reja tarkibi</h2>
      <ol className="mt-4 divide-y divide-line border-y border-line">
        {PARTS.map(([name, text]) => (
          <li key={name} className="grid gap-1 py-3 sm:grid-cols-[13rem_1fr] sm:gap-5">
            <b>{name}</b>
            <span className="text-muted">{text}</span>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 text-xl font-bold">Biznes-reja tuzish: 6 qadam</h2>
      <ol className="mt-4 list-decimal space-y-4 pl-5 marker:font-bold marker:text-brand">
        {STEPS.map(([name, text]) => (
          <li key={name} className="pl-1">
            <h3 className="font-bold">{name}</h3>
            <p className="text-muted">{text}</p>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 text-xl font-bold">NPV, IRR va DSCR nimani bildiradi</h2>
      <dl className="mt-4 space-y-4">
        {TERMS.map(([code, name, text]) => (
          <div key={code}>
            <dt><b>{code}</b> <span className="text-muted">({name})</span></dt>
            <dd className="text-muted">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4">
        Misol: yillik kredit to&apos;lovi 100 mln so&apos;m, uni to&apos;lashga qolgan pul 150 mln
        so&apos;m bo&apos;lsa, DSCR 1,5 ga teng.
      </p>

      <h2 className="mt-10 text-xl font-bold">Ko&apos;p uchraydigan xatolar</h2>
      <ul className="mt-4 list-disc space-y-1.5 pl-5">
        {MISTAKES.map((text) => <li key={text}>{text}</li>)}
      </ul>

      <h2 className="mt-10 text-xl font-bold">Hisob-kitobni avtomatik qilish</h2>
      <p className="mt-3">
        TEO AI formasiga narx, hajm, xarajat va kredit shartlarini kiritasiz. Ko&apos;rsatkichlar
        formulalar bilan hisoblanadi, matn shu raqamlar asosida yoziladi. Sohangizga yaqin{" "}
        <Link href="/katalog" className="font-semibold text-brand hover:underline">
          biznes-reja namunasidan
        </Link>{" "}
        boshlasangiz, forma taxminiy raqamlar bilan to&apos;lgan bo&apos;ladi.
      </p>
      <Link href="/new" className="btn-primary mt-6">Biznes-reja tayyorlash</Link>
    </article>
  );
}

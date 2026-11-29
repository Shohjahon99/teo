import Link from "next/link";

const steps = [
  {
    title: "Loyiha ma'lumotlarini kiriting",
    text: "Kompaniya, mahsulot, investitsiya va kredit shartlari — 6 bosqichli oddiy forma.",
  },
  {
    title: "Moliyaviy ko'rsatkichlar hisoblanadi",
    text: "NPV, IRR, qoplanish muddati, DSCR, zararsizlik nuqtasi va kredit qaytarish jadvali aniq formulalar bilan hisoblanadi — AI taxmin qilmaydi.",
  },
  {
    title: "AI hujjat matnini yozadi",
    text: "Bozor tahlili, marketing, operatsion va tashkiliy reja, xavflar tahlili — hisoblangan raqamlarga tayanib yoziladi.",
  },
  {
    title: "Word yoki PDF yuklab oling",
    text: "Bankka topshirishga tayyor, jadvallari to'liq rasmiylashtirilgan hujjat.",
  },
];

const sections = [
  "Loyiha pasporti",
  "Kompaniya haqida",
  "Loyiha tavsifi va maqsadi",
  "Mahsulot va xizmat tavsifi",
  "Bozor tahlili",
  "Marketing rejasi",
  "Ishlab chiqarish rejasi",
  "Tashkiliy reja va kadrlar",
  "Investitsiya rejasi",
  "Moliyaviy reja",
  "Samaradorlik ko'rsatkichlari",
  "Xavflar tahlili",
  "Xulosa",
];

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-5">
      <section className="pt-16 pb-12">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">
          O&apos;zbekiston banklari uchun
        </p>
        <h1 className="mt-3 text-4xl sm:text-5xl font-bold leading-tight tracking-tight">
          Biznes-reja va TEO hujjatini
          <br />
          bir necha daqiqada tayyorlang
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted leading-relaxed">
          Kredit olish uchun bank talab qiladigan texnik-iqtisodiy asoslash
          hujjatini loyihangiz ma&apos;lumotlari asosida avtomatik tayyorlaydigan
          platforma. Moliyaviy hisob-kitoblar aniq formulalar bilan bajariladi,
          matn esa AI tomonidan shu raqamlarga tayanib yoziladi.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/new" className="btn-primary">
            Hujjat tayyorlashni boshlash
          </Link>
          <span className="text-sm text-muted">
            Ro&apos;yxatdan o&apos;tish shart emas
          </span>
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-2 py-10 border-t border-line">
        {steps.map((step, i) => (
          <div key={step.title} className="flex gap-4">
            <span className="shrink-0 inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-brand text-sm font-bold">
              {i + 1}
            </span>
            <div>
              <h3 className="font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm text-muted leading-relaxed">
                {step.text}
              </p>
            </div>
          </div>
        ))}
      </section>

      <section className="py-10 border-t border-line">
        <h2 className="text-xl font-bold">Hujjat tarkibi</h2>
        <p className="mt-2 text-sm text-muted">
          Hujjat banklar qabul qiladigan standart TEO tuzilishida shakllantiriladi.
        </p>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section, i) => (
            <li
              key={section}
              className="flex items-baseline gap-2 text-sm rounded-md bg-surface px-3 py-2"
            >
              <span className="text-xs font-semibold text-brand tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{section}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="py-10 border-t border-line">
        <h2 className="text-xl font-bold">Hisoblanadigan ko&apos;rsatkichlar</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["NPV", "Sof joriy qiymat"],
            ["IRR", "Ichki rentabellik darajasi"],
            ["Payback", "Oddiy va diskontlangan qoplanish muddati"],
            ["DSCR", "Kredit xizmatini qoplash koeffitsienti"],
            ["PI", "Rentabellik indeksi"],
            ["Break-even", "Zararsizlik nuqtasi"],
            ["Annuitet", "Kredit qaytarish jadvali"],
            ["P&L", "5 yillik daromad-xarajat prognozi"],
          ].map(([code, label]) => (
            <div
              key={code}
              className="rounded-lg border border-line px-4 py-3"
            >
              <div className="font-semibold text-brand">{code}</div>
              <div className="mt-0.5 text-xs text-muted leading-snug">
                {label}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

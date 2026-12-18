import Link from "next/link";
import { Suspense } from "react";
import BonusNote from "@/components/BonusNote";
import FaqList from "@/components/FaqList";
import HomeReady from "@/components/HomeReady";
import JsonLd from "@/components/JsonLd";
import Reveal from "@/components/Reveal";
import { CONTACT_PHONE, SITE_URL } from "@/lib/site";
import { TEMPLATES } from "@/lib/templates";

export const metadata = { alternates: { canonical: "/" } };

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
    title: "Word, PDF yoki Excel yuklab oling",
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

const metrics = [
  ["NPV", "Sof joriy qiymat"],
  ["IRR", "Ichki rentabellik darajasi"],
  ["Payback", "Oddiy va diskontlangan qoplanish muddati"],
  ["DSCR", "Kredit xizmatini qoplash koeffitsienti"],
  ["PI", "Rentabellik indeksi"],
  ["Break-even", "Zararsizlik nuqtasi"],
  ["Annuitet", "Kredit qaytarish jadvali"],
  ["P&L", "5 yillik daromad-xarajat prognozi"],
];

function DocPreview() {
  const bars = [38, 52, 61, 74, 88];
  return (
    <div className="hero-doc relative mx-auto w-full max-w-sm" aria-hidden="true">
      <div className="hero-doc-card rounded-2xl border border-line bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="h-2.5 w-24 rounded-full bg-ink/80" />
          <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
            TEO
          </span>
        </div>
        <div className="mt-4 space-y-2">
          <div className="skel h-2 w-full" style={{ animationDelay: "0ms" }} />
          <div className="skel h-2 w-11/12" style={{ animationDelay: "120ms" }} />
          <div className="skel h-2 w-4/5" style={{ animationDelay: "240ms" }} />
        </div>
        <div className="mt-5 flex h-28 items-end gap-2 rounded-lg bg-surface px-3 pb-3 pt-4">
          {bars.map((h, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <div
                className="hero-bar w-full rounded-t-md bg-brand"
                style={{ height: `${h}%`, animationDelay: `${600 + i * 120}ms` }}
              />
              <span className="text-[9px] text-muted">{i + 1}-yil</span>
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            ["NPV", "+1,2 mlrd"],
            ["IRR", "27,4%"],
            ["DSCR", "1,62"],
          ].map(([k, v], i) => (
            <div
              key={k}
              className="hero-chip rounded-lg border border-line px-2 py-1.5"
              style={{ animationDelay: `${1300 + i * 150}ms` }}
            >
              <div className="text-[10px] font-semibold text-muted">{k}</div>
              <div className="text-sm font-bold text-brand tabular-nums">{v}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="hero-badge absolute -left-2 sm:-left-6 -top-5 rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold shadow-lg">
        <span className="mr-1 text-brand">✓</span> Bank talablariga mos
      </div>
      <div className="hero-badge hero-badge-2 absolute -right-2 sm:-right-4 -bottom-6 rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold shadow-lg">
        📄 Word · PDF · Excel
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="relative overflow-hidden">
      <JsonLd
        data={{
          "@graph": [
            {
              "@type": "Organization",
              "@id": `${SITE_URL}/#org`,
              name: "TEO AI",
              url: SITE_URL,
              logo: `${SITE_URL}/icon.svg`,
              telephone: CONTACT_PHONE.replace(/\s/g, ""),
              areaServed: "UZ",
            },
            {
              "@type": "WebSite",
              name: "TEO AI",
              alternateName: "teoai.uz",
              url: SITE_URL,
              inLanguage: "uz",
              publisher: { "@id": `${SITE_URL}/#org` },
            },
          ],
        }}
      />
      <div className="hero-blob hero-blob-1" aria-hidden="true" />
      <div className="hero-blob hero-blob-2" aria-hidden="true" />

      <div className="relative mx-auto max-w-5xl px-5">
        <section className="grid items-center gap-12 pt-16 pb-14 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="enter text-xs font-semibold uppercase tracking-wider text-brand">
              O&apos;zbekiston banklari uchun
            </p>
            <h1
              className="enter mt-3 text-4xl sm:text-5xl lg:text-[2.85rem] font-bold leading-tight tracking-tight"
              style={{ animationDelay: "100ms" }}
            >
              Biznes-reja va TEO hujjatini
              <br />
              <span className="text-shine">bir necha daqiqada</span> tayyorlang
            </h1>
            <p
              className="enter mt-5 max-w-2xl text-lg text-muted leading-relaxed"
              style={{ animationDelay: "220ms" }}
            >
              Kredit olish uchun bank talab qiladigan texnik-iqtisodiy asoslash
              hujjatini loyihangiz ma&apos;lumotlari asosida avtomatik
              tayyorlaydigan platforma. Moliyaviy hisob-kitoblar aniq formulalar
              bilan bajariladi, matn esa AI tomonidan shu raqamlarga tayanib
              yoziladi.
            </p>
            <div
              className="enter mt-8 flex flex-wrap items-center gap-3"
              style={{ animationDelay: "340ms" }}
            >
              <Link href="/new" className="btn-primary btn-shine group">
                Hujjat tayyorlashni boshlash
                <span className="transition-transform duration-200 group-hover:translate-x-1">
                  →
                </span>
              </Link>
              <span className="text-sm text-muted">
                <Suspense fallback="Hisob-kitob bepul">
                  <BonusNote />
                </Suspense>
              </span>
            </div>
          </div>
          <div className="enter" style={{ animationDelay: "300ms" }}>
            <DocPreview />
          </div>
        </section>

        <Suspense fallback={null}>
          <HomeReady />
        </Suspense>

        <section className="grid gap-5 sm:grid-cols-2 py-10 border-t border-line">
          {steps.map((step, i) => (
            <Reveal key={step.title} delay={i * 100}>
              <div className="lift flex h-full gap-4 rounded-xl border border-transparent p-4">
                <span className="step-num shrink-0 inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-brand text-sm font-bold">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm text-muted leading-relaxed">
                    {step.text}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </section>

        <section className="py-10 border-t border-line">
          <Reveal>
            <h2 className="text-xl font-bold">Hujjat tarkibi</h2>
            <p className="mt-2 text-sm text-muted">
              Hujjat banklar qabul qiladigan standart TEO tuzilishida
              shakllantiriladi.
            </p>
          </Reveal>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {sections.map((section, i) => (
              <Reveal as="li" key={section} delay={i * 45}>
                <div className="slide flex items-baseline gap-2 text-sm rounded-md bg-surface px-3 py-2">
                  <span className="text-xs font-semibold text-brand tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{section}</span>
                </div>
              </Reveal>
            ))}
          </ul>
        </section>

        <section className="py-10 border-t border-line">
          <Reveal>
            <h2 className="text-xl font-bold">
              Hisoblanadigan ko&apos;rsatkichlar
            </h2>
          </Reveal>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map(([code, label], i) => (
              <Reveal key={code} delay={i * 70}>
                <div className="lift h-full rounded-lg border border-line bg-white px-4 py-3">
                  <div className="font-semibold text-brand">{code}</div>
                  <div className="mt-0.5 text-xs text-muted leading-snug">
                    {label}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="py-10 border-t border-line">
          <Reveal>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-xl font-bold">Sohangiz bo&apos;yicha biznes-reja namunalari</h2>
              <Link href="/katalog" className="text-sm font-semibold text-brand hover:underline">
                Barchasi ({TEMPLATES.length})
              </Link>
            </div>
            <ul className="mt-5 flex flex-wrap gap-2 text-sm">
              {TEMPLATES.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/katalog/${item.slug}`}
                    className="block rounded-md border border-line bg-white px-3 py-2 hover:border-brand"
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        <section className="py-10 border-t border-line">
          <h2 className="mb-5 text-xl font-bold">Ko&apos;p beriladigan savollar</h2>
          <FaqList />
          <p className="mt-5 text-sm text-muted">
            Birinchi marta yozyapsizmi?{" "}
            <Link href="/qollanma" className="font-semibold text-brand hover:underline">
              Biznes-reja qanday tuziladi: bosqichma-bosqich qo&apos;llanma
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}

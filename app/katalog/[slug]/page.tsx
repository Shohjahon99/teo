import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { notFound } from "next/navigation";
import { calculateFinancials } from "@/lib/finance";
import { formatMoney, formatNumber } from "@/lib/labels";
import { SITE_URL } from "@/lib/site";
import { TEMPLATES, findTemplate, templateInput } from "@/lib/templates";

/** Yo'q namuna: Next.js 200 + noindex qaytaradi, qidiruvga tushmaydi. */
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return TEMPLATES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const template = findTemplate(slug);
  if (!template) return {};
  return {
    title: `${template.title} biznes-rejasi: namuna va hisob-kitob | TEO AI`,
    description: `${template.summary} Investitsiya, 5 yillik daromad va xarajat, NPV va qoplanish muddati hisoblangan namuna.`,
    alternates: { canonical: `/katalog/${slug}` },
  };
}

export default async function TemplatePage({ params }: Props) {
  const { slug } = await params;
  const template = findTemplate(slug);
  if (!template) notFound();

  const input = templateInput(template);
  const fin = calculateFinancials(input);
  const facts: [string, string][] = [
    ["Loyiha qiymati", `${formatMoney(fin.totalInvestment)} so'm`],
    ["Kredit", `${formatMoney(fin.loanAmount)} so'm, ${input.loanTermMonths} oy`],
    ["Yillik sotuv", `${formatMoney(input.annualVolume)} ${input.unitName}`],
    ["Narxi", `${formatMoney(input.unitPrice)} so'm / ${input.unitName}`],
    ["Yangi ish o'rinlari", `${input.newEmployees} ta`],
    [
      "Qoplanish muddati",
      fin.paybackPeriodYears === null ? "aniqlanmadi" : `${formatNumber(fin.paybackPeriodYears)} yil`,
    ],
    ["NPV", `${formatMoney(Math.round(fin.npv))} so'm`],
    ["Minimal DSCR", fin.minDscr === null ? "aniqlanmadi" : formatNumber(fin.minDscr)],
  ];

  const others = TEMPLATES.filter((item) => item.slug !== slug).sort(
    (a, b) => Number(b.category === template.category) - Number(a.category === template.category)
  );

  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <JsonLd
        data={{
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Biznes-reja namunalari", item: `${SITE_URL}/katalog` },
            { "@type": "ListItem", position: 2, name: template.title, item: `${SITE_URL}/katalog/${slug}` },
          ],
        }}
      />
      <Link href="/katalog" className="text-sm font-semibold text-brand hover:underline">
        ← Barcha namunalar
      </Link>
      <h1 className="mt-4 text-3xl font-bold tracking-tight">
        {template.title}: biznes-reja namunasi
      </h1>
      <p className="mt-3 leading-relaxed text-muted">{input.projectDescription}</p>

      <h2 className="mt-9 text-lg font-bold">Misoldagi raqamlar</h2>
      <dl className="mt-3 divide-y divide-line border-y border-line text-sm">
        {facts.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-2.5">
            <dt className="text-muted">{label}</dt>
            <dd className="text-right font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-9 text-lg font-bold">Investitsiya nimalarga ketadi</h2>
      <dl className="mt-3 divide-y divide-line border-y border-line text-sm">
        {input.investmentItems.map((item) => (
          <div key={item.name} className="flex justify-between gap-6 py-2.5">
            <dt className="text-muted">{item.name}</dt>
            <dd className="text-right font-semibold tabular-nums">{formatMoney(item.amount)} so&apos;m</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-9 text-lg font-bold">5 yillik moliyaviy prognoz, mln so&apos;m</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full whitespace-nowrap text-right text-sm tabular-nums">
          <thead className="border-y border-line text-muted">
            <tr>
              <th scope="col" className="py-2.5 pr-4 text-left font-normal">Yil</th>
              <th scope="col" className="py-2.5 pr-4 font-normal">Tushum</th>
              <th scope="col" className="py-2.5 pr-4 font-normal">Sof foyda</th>
              <th scope="col" className="py-2.5 font-normal">Kredit to&apos;lovi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line border-b border-line">
            {fin.years.map((row) => (
              <tr key={row.year}>
                <th scope="row" className="py-2.5 pr-4 text-left font-normal">{row.year}</th>
                {[row.revenue, row.netProfit, row.debtService].map((value, i) => (
                  <td key={i} className="py-2.5 pr-4 font-semibold last:pr-0">{formatMoney(Math.round(value / 1e6))}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted">
        Bu bozor tadqiqoti emas, formani ko&apos;rsatish uchun taxminiy misol.
        Natija siz kiritadigan raqamlarga qarab butunlay o&apos;zgaradi.
      </p>

      <h2 className="mt-9 text-lg font-bold">Avval shularni aniqlang</h2>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
        {template.checklist.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <Link href={`/new?namuna=${template.slug}`} className="btn-primary mt-9">
        Shu namuna bilan boshlash
      </Link>

      <nav aria-label="Boshqa namunalar" className="mt-12 border-t border-line pt-6 text-sm">
        <h2 className="text-lg font-bold">Boshqa biznes-reja namunalari</h2>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          {others.slice(0, 6).map((item) => (
            <li key={item.slug}>
              <Link href={`/katalog/${item.slug}`} className="text-brand hover:underline">{item.title}</Link>
            </li>
          ))}
          <li>
            <Link href="/qollanma" className="text-brand hover:underline">Biznes-reja qanday tuziladi</Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}

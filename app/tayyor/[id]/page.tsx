import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DocPaper from "@/components/DocPaper";
import ReadyDownload from "@/components/ReadyDownload";
import { ReadyPrice } from "@/components/ReadyList";
import { buildDocument } from "@/lib/document";
import { formatMoney } from "@/lib/labels";
import { loadReady, readyAccess } from "@/lib/ready";

export const instant = false;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await loadReady((await params).id);
  if (!item?.visible) return { title: "Tayyor biznes-reja — TEO AI", robots: { index: false } };
  return {
    title: `${item.title}: tayyor biznes-reja (Word, PDF)`,
    description: `${item.text ? `${item.text.replace(/[.\s]+$/, "")}. ` : ""}Tayyor biznes-rejani Word yoki PDF ko'rinishida yuklab oling.`,
    alternates: { canonical: `/tayyor/${item.id}` },
  };
}

export default async function ReadyPlanPage({ params }: Props) {
  const item = await loadReady((await params).id);
  if (!item) notFound();
  const access = await readyAccess(item);
  if (access === "hidden") notFound();
  const { financials: fin } = item.plan;

  // Faqat boshlanishi yuboriladi; to'liq matn yuklab olingan faylda.
  const all = buildDocument(item.plan);
  const headings = all.flatMap((block, i) => (block.kind === "heading" ? [i] : []));
  const blocks = all.slice(0, headings[2] ?? 4);
  const facts = [
    ["Loyiha qiymati", `${formatMoney(fin.totalInvestment)} so'm`],
    ["Kredit", fin.loanAmount > 0 ? `${formatMoney(fin.loanAmount)} so'm` : ""],
    ["Qoplanish muddati", fin.paybackPeriodYears ? `${fin.paybackPeriodYears.toFixed(1).replace(".", ",")} yil` : ""],
  ].filter(([, value]) => value);

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <Link href="/tayyor" className="text-sm font-semibold text-brand hover:underline">← Tayyor rejalar</Link>
      {item.visible ? null : (
        <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
          Bu reja saytda ko&apos;rinmaydi.
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-start justify-between gap-5 border-b border-line pb-6">
        <div className="max-w-xl">
          <h1 className="text-2xl font-bold">{item.title}</h1>
          {item.text ? <p className="mt-2 leading-relaxed text-muted">{item.text}</p> : null}
        </div>
        <div className="flex items-center gap-4 text-lg">
          <ReadyPrice price={item.price} />
          <ReadyDownload item={item} />
        </div>
      </div>
      <dl className="mt-5 grid gap-4 sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-sm text-muted">
        Quyida hujjatning boshlanishi. Tashkilot nomi va rekvizitlar o&apos;rni bo&apos;sh qoldirilgan. Raqamlar
        namunaviy: bankka topshirishdan oldin o&apos;zingiznikiga almashtiring.
      </p>
      <DocPaper plan={item.plan} blocks={blocks} images={false} />

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line p-6">
        <div>
          <p className="font-semibold">To&apos;liq hujjat Word va PDF ko&apos;rinishida</p>
          {access === "buy" ? <p className="mt-1"><ReadyPrice price={item.price} /></p> : null}
        </div>
        <ReadyDownload item={item} />
      </div>
    </div>
  );
}

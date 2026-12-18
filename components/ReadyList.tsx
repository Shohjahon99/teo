import Link from "next/link";
import ReadyDownload from "@/components/ReadyDownload";
import { formatMoney } from "@/lib/labels";
import { readyAccess, type Ready } from "@/lib/ready";

export function ReadyPrice({ price }: { price: number }) {
  return price ? (
    <span className="whitespace-nowrap font-bold">{formatMoney(price)} so&apos;m</span>
  ) : (
    <span className="font-bold text-brand">Bepul</span>
  );
}

/** Tayyor rejalar kartalari. */
export default async function ReadyList({ items }: { items: Ready[] }) {
  const rows = await Promise.all(items.map(async (item) => ({ item, access: await readyAccess(item) })));
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map(({ item, access }) => (
        <li key={item.id} className="flex flex-col rounded-xl border border-line bg-white p-5">
          <h3 className="font-semibold leading-snug">
            <Link href={`/tayyor/${item.id}`} className="hover:text-brand">{item.title}</Link>
          </h3>
          {item.text ? <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.text}</p> : null}
          <p className="mt-3 text-sm text-muted">
            Loyiha qiymati: <b className="text-ink">{formatMoney(item.plan.financials.totalInvestment)} so&apos;m</b>
          </p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
            {item.price && access === "full" ? (
              <span className="text-sm font-semibold text-brand">Sizga ochiq</span>
            ) : (
              <ReadyPrice price={item.price} />
            )}
            <ReadyDownload item={item} />
          </div>
        </li>
      ))}
    </ul>
  );
}

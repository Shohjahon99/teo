import { formatMoney } from "@/lib/labels";

/** Narx; `old` kattaroq bo'lsa, ustidan chizilgan eski narx bilan. */
export default function PriceTag({ now, old }: { now: number; old?: number }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2.5 tabular-nums">
      <span className="text-2xl font-bold">{formatMoney(now)} so&apos;m</span>
      {old && old > now ? (
        <s className="text-sm text-muted">
          <span className="sr-only">Chegirmasiz narx: </span>
          {formatMoney(old)}
        </s>
      ) : null}
    </span>
  );
}

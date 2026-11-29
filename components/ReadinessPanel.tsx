import type { RuleLevel, RuleResult } from "@/lib/types";

const STYLES: Record<
  RuleLevel,
  { badge: string; box: string; icon: string; label: string }
> = {
  ok: {
    badge: "bg-emerald-100 text-emerald-800",
    box: "border-emerald-200 bg-emerald-50",
    icon: "✓",
    label: "Mos",
  },
  warn: {
    badge: "bg-amber-100 text-amber-900",
    box: "border-amber-200 bg-amber-50",
    icon: "!",
    label: "Diqqat",
  },
  fail: {
    badge: "bg-red-100 text-red-800",
    box: "border-red-200 bg-red-50",
    icon: "✕",
    label: "Muammo",
  },
};

export function ReadinessPanel({
  results,
  compact = false,
}: {
  results: RuleResult[];
  compact?: boolean;
}) {
  if (results.length === 0) return null;

  const failCount = results.filter((r) => r.level === "fail").length;
  const warnCount = results.filter((r) => r.level === "warn").length;
  const overall: RuleLevel =
    failCount > 0 ? "fail" : warnCount > 0 ? "warn" : "ok";

  const summary =
    overall === "ok"
      ? "Barcha asosiy ko'rsatkichlar bank talablariga mos keladi."
      : overall === "warn"
        ? `${warnCount} ta ko'rsatkich e'tibor talab qiladi.`
        : `${failCount} ta jiddiy muammo bor${warnCount > 0 ? `, yana ${warnCount} ta ogohlantirish` : ""}.`;

  return (
    <section
      className={`rounded-xl border ${STYLES[overall].box} ${compact ? "p-3" : "p-4"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className={compact ? "text-sm font-semibold" : "font-semibold"}>
            Bank talablariga moslik
          </h3>
          <p className="mt-0.5 text-xs text-muted">{summary}</p>
        </div>
      </div>

      <ul className={`mt-3 space-y-2 ${compact ? "text-xs" : "text-sm"}`}>
        {results.map((rule) => {
          const style = STYLES[rule.level];
          return (
            <li key={rule.id} className="flex gap-2">
              <span
                className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${style.badge}`}
                aria-label={style.label}
              >
                {style.icon}
              </span>
              <span>
                <span className="font-medium">{rule.title}.</span>{" "}
                <span className="text-muted">{rule.detail}</span>
              </span>
            </li>
          );
        })}
      </ul>

      {!compact ? (
        <p className="mt-3 text-xs text-muted">
          Chegaralar O&apos;zbekiston banklarida keng tarqalgan amaliyotga
          asoslangan. Har bir bank o&apos;z talabini qo&apos;yishi mumkin —
          aniqlik uchun bankning o&apos;zi bilan tekshiring. Bu tekshiruv
          hujjatga kiritilmaydi.
        </p>
      ) : null}
    </section>
  );
}

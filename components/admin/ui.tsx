import Link from "next/link";
import type { ReactNode } from "react";
import ShowActive from "./ShowActive";

const ICONS = {
  home: "M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z",
  tag: "M4 4h7l9 9-7 7-9-9zM8 8h.01",
  card: "M3 6h18v12H3zM3 10h18M7 15h3",
  users:
    "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5c1.8.9 3 2.9 3 5.5",
  doc: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  check: "M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM9 12l2 2 4-4",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
  alert: "M12 4l9 16H3zM12 10v4M12 17h.01",
  chevron: "M6 9l6 6 6-6",
  star: "M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8L7 19l1.1-5.5L4 9.7 9.6 9z",
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

export type Tone = "good" | "warn" | "bad" | "info" | "muted";

const TONES: Record<Tone, string> = {
  good: "bg-emerald-50 text-emerald-800",
  warn: "bg-amber-50 text-amber-800",
  bad: "bg-red-50 text-red-700",
  info: "bg-sky-50 text-sky-800",
  muted: "bg-slate-100 text-slate-600",
};

/** Holat belgisi: rang yonida doim matn turadi. */
export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}

export function Card({
  title,
  action,
  className = "",
  children,
}: {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`min-w-0 rounded-xl border border-line bg-white ${className}`}>
      {title ? (
        <div className="flex items-center justify-between gap-4 px-5 pt-4">
          <h2 className="font-semibold">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** Bitta raqamli ko'rsatkich. */
export function Stat({ label, value, unit, note }: { label: string; value: string; unit?: string; note?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-white p-3.5 sm:p-5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1.5 whitespace-nowrap text-lg font-bold tracking-tight sm:text-2xl">
        {value}
        {unit ? <span className="ml-1 text-xs font-medium text-muted sm:text-sm">{unit}</span> : null}
      </dd>
      {note ? <dd className="mt-1 text-xs text-muted">{note}</dd> : null}
    </div>
  );
}

export function Avatar({ name }: { name: string }) {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("");
  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold uppercase text-brand"
    >
      {initials}
    </span>
  );
}

export function Empty({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-5 py-12 text-center text-sm text-muted">
      <Icon name={icon} className="size-8 text-slate-300" />
      <p>{children}</p>
    </div>
  );
}

/** Manzil: bo'sh qiymatlar tashlab yuboriladi. */
export function link(base: string, values: Record<string, string | number | undefined>) {
  const query = new URLSearchParams(
    Object.entries(values).flatMap(([key, value]) => (value ? [[key, String(value)]] : []))
  ).toString();
  return query ? `${base}?${query}` : base;
}

/** Qidiruv va tayyor filtrlar; `params` — sahifaning hozirgi holati. */
export function Filters({
  base,
  q,
  active,
  options,
  placeholder,
}: {
  base: string;
  q: string;
  active: string;
  options: [value: string, label: string][];
  placeholder: string;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center md:justify-between">
      <nav aria-label="Filtr" className="no-bar relative flex gap-1 overflow-x-auto">
        {options.map(([value, label]) => (
          <Link
            key={value}
            href={link(base, { q, holat: value })}
            aria-current={value === active ? "true" : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${
              value === active ? "bg-brand text-white" : "text-muted hover:bg-surface hover:text-ink"
            }`}
          >
            {label}
          </Link>
        ))}
        <ShowActive />
      </nav>
      <form action={base} className="relative md:w-64">
        {active ? <input type="hidden" name="holat" value={active} /> : null}
        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          aria-label={placeholder}
          placeholder={placeholder}
          className="field-input !pl-9"
        />
      </form>
    </div>
  );
}

export const PAGE_SIZE = 30;

export function pageOf(value: unknown, total: number): { page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(value)) || 1));
  return { page, pages };
}

/** Oldingi/keyingi sahifa. */
export function Pager({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  if (pages < 2) return null;
  const style = "font-semibold text-brand hover:underline";
  return (
    <nav aria-label="Sahifalar" className="flex items-center justify-between gap-5 border-t border-line px-5 py-3 text-sm">
      {page > 1 ? <Link className={style} href={href(page - 1)}>← Oldingi</Link> : <span />}
      <span className="text-muted">{page} / {pages}</span>
      {page < pages ? <Link className={style} href={href(page + 1)}>Keyingi →</Link> : <span />}
    </nav>
  );
}

export const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 100) ?? "";

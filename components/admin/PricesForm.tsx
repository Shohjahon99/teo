"use client";

import { useState } from "react";
import PriceTag from "@/components/PriceTag";
import { formatMoney } from "@/lib/labels";
import type { Prices } from "@/lib/settings";
import { useAdmin } from "./useAdmin";

const PLANS = [
  { title: "1 ta hujjat", text: "Word va PDF, AI yordamida", now: "doc", old: "docOld" },
  { title: "Hujjat + mutaxassis", text: "Mutaxassis tekshirib, tasdiqlaydi", now: "expert", old: "expertOld" },
] as const;

export default function PricesForm({ value }: { value: Prices }) {
  const { busy, error, send } = useAdmin();
  const [form, setForm] = useState(value);
  const [base, setBase] = useState(value);
  const [saved, setSaved] = useState(false);
  const dirty = (Object.keys(form) as (keyof Prices)[]).some((key) => form[key] !== base[key]);
  const change = (next: Partial<Prices>) => {
    setForm({ ...form, ...next });
    setSaved(false);
  };
  const input = (key: "doc" | "docOld" | "expert" | "expertOld", label: string, hint?: string) => (
    <label className="block">
      <span className="field-label">{label}</span>
      <span className="relative block">
        <input
          className="field-input !pr-14"
          inputMode="numeric"
          placeholder="yo'q"
          value={form[key] ? formatMoney(form[key]) : ""}
          onChange={(e) => change({ [key]: Number(e.target.value.replace(/\D/g, "").slice(0, 8)) })}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted">so&apos;m</span>
      </span>
      {hint ? <span className="field-hint block">{hint}</span> : null}
    </label>
  );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (await send("prices", form)) {
          setBase(form);
          setSaved(true);
        }
      }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        {PLANS.map((plan) => {
          const now = form[plan.now];
          const old = form[plan.old];
          return (
            <fieldset key={plan.now} className="min-w-0 rounded-xl border border-line bg-white">
              <legend className="sr-only">{plan.title}</legend>
              <div className="rounded-t-xl border-b border-line bg-brand-soft/60 px-5 py-4">
                <p className="font-semibold">{plan.title}</p>
                <p className="text-sm text-muted">{plan.text}</p>
                <p className="mt-3 flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1" aria-live="polite">
                  <PriceTag now={now} old={old} />
                  {old > now && now > 0 ? (
                    <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">
                      −{Math.round((1 - now / old) * 100)}%
                    </span>
                  ) : null}
                </p>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
                {input(plan.now, "Amaldagi narx")}
                {input(plan.old, "Ustidan chizilgan", "Bo'sh qolsa, ko'rsatilmaydi")}
              </div>
            </fieldset>
          );
        })}
      </div>
      <label className="mt-4 flex cursor-pointer items-center justify-between gap-5 rounded-xl border border-line bg-white px-5 py-4">
        <span>
          <span className="block font-semibold">Birinchi hujjat bepul</span>
          <span className="text-sm text-muted">Har bir yangi foydalanuvchiga 1 ta bonus hujjat</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={form.bonus}
          onChange={(e) => change({ bonus: e.target.checked })}
        />
        <span
          aria-hidden="true"
          className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-brand peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20"
        />
      </label>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button className="btn-primary" disabled={busy || !dirty}>{busy ? "Saqlanmoqda…" : "Saqlash"}</button>
        {dirty && !busy ? (
          <button type="button" className="text-sm font-semibold text-muted hover:text-ink" onClick={() => change(base)}>
            Bekor qilish
          </button>
        ) : null}
        {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
        {saved ? <p role="status" className="text-sm font-semibold text-brand">✓ Saqlandi, saytda yangilandi</p> : null}
      </div>
    </form>
  );
}

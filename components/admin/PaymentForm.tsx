"use client";

import { useState, type ReactNode } from "react";
import type { PayField } from "@/lib/pay-settings";
import { useAdmin } from "./useAdmin";

type Values = Record<PayField, string>;

function Section({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <fieldset className="mt-4 min-w-0 rounded-xl border border-line bg-white p-5">
      <legend className="sr-only">{title}</legend>
      <p className="font-semibold">{title}</p>
      <p className="mt-0.5 text-sm text-muted">{text}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

export default function PaymentForm({ on, hasKeys, value }: { on: boolean; hasKeys: boolean; value: Values }) {
  const { busy, error, send } = useAdmin();
  const [form, setForm] = useState(value);
  const [enabled, setEnabled] = useState(on);
  const [base, setBase] = useState({ form: value, enabled: on });
  const [note, setNote] = useState("");
  // Ulangan bo'lsa kalit maydonlari yig'ilib turadi.
  const [editKeys, setEditKeys] = useState(!hasKeys);
  const dirty =
    enabled !== base.enabled || (Object.keys(form) as PayField[]).some((key) => form[key] !== base.form[key]);

  const input = (name: PayField, label: string, hint?: string, extra: { secret?: boolean; digits?: boolean } = {}) => (
    <label className="block">
      <span className="field-label">{label}</span>
      <input
        className="field-input"
        type={extra.secret ? "password" : "text"}
        autoComplete={extra.secret ? "new-password" : "off"}
        inputMode={extra.digits ? "numeric" : undefined}
        spellCheck={false}
        maxLength={300}
        placeholder={extra.secret && hasKeys ? "saqlangan, o'zgartirish uchun yozing" : undefined}
        value={form[name]}
        onChange={(e) => {
          setForm({ ...form, [name]: e.target.value });
          setNote("");
        }}
      />
      {hint ? <span className="field-hint block">{hint}</span> : null}
    </label>
  );

  return (
    <form
      autoComplete="off"
      onSubmit={async (e) => {
        e.preventDefault();
        setNote("");
        if (await send("payment", { ...form, on: enabled })) {
          // Kalit brauzerda qolmasin.
          const next = { ...form, ATMOS_CONSUMER_KEY: "", ATMOS_CONSUMER_SECRET: "" };
          setForm(next);
          setBase({ form: next, enabled });
          if (hasKeys || form.ATMOS_CONSUMER_KEY) setEditKeys(false);
          setNote(enabled ? "Saqlandi, saytda to'lov yoqilgan" : "Saqlandi, to'lov o'chiq");
        }
      }}
    >
      <label className="flex cursor-pointer items-center justify-between gap-5 rounded-xl border border-line bg-white px-5 py-4">
        <span>
          <span className="block font-semibold">Saytda to&apos;lov qabul qilish</span>
          <span className="text-sm text-muted">
            Yoqilsa, yangi hujjatlar &quot;Narxlar&quot; bo&apos;limidagi narxda sotiladi. O&apos;chirilsa, yangi hujjatlar bepul bo&apos;ladi.
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={enabled}
          onChange={(e) => {
            setEnabled(e.target.checked);
            setNote("");
          }}
        />
        <span
          aria-hidden="true"
          className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-brand peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20"
        />
      </label>

      {editKeys ? (
        <Section title="ATMOS kalitlari" text="Shartnomadan keyin ATMOS beradi. Saqlangan kalit bu yerda qayta ko'rsatilmaydi.">
          {input("ATMOS_CONSUMER_KEY", "Consumer Key", undefined, { secret: true })}
          {input("ATMOS_CONSUMER_SECRET", "Consumer Secret", undefined, { secret: true })}
          {input("ATMOS_STORE_ID", "Store ID", "Do'kon raqami", { digits: true })}
          <div className="sm:col-span-2">
            <button
              type="button"
              className="btn-ghost"
              disabled={busy}
              onClick={async () => {
                setNote("");
                if (await send("payment", { ...form, op: "test" })) setNote("ATMOS kalitlarni qabul qildi");
              }}
            >
              Kalitlarni tekshirish
            </button>
          </div>
        </Section>
      ) : (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white px-5 py-4">
          <p>
            <span className="block font-semibold">ATMOS kalitlari saqlangan</span>
            <span className="text-sm text-muted">Store ID: {form.ATMOS_STORE_ID || "kiritilmagan"}</span>
          </p>
          <button type="button" className="btn-ghost" onClick={() => setEditKeys(true)}>Almashtirish</button>
        </div>
      )}

      <Section title="Tashkilot" text="Oferta va maxfiylik sahifalarida hammaga ko'rinadi.">
        {input("LEGAL_NAME", "Nomi")}
        {input("LEGAL_STIR", "STIR", "9 ta raqam", { digits: true })}
      </Section>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button className="btn-primary" disabled={busy || !dirty}>{busy ? "Kuting…" : "Saqlash"}</button>
        {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
        {note ? <p role="status" className="text-sm font-semibold text-brand">✓ {note}</p> : null}
      </div>
    </form>
  );
}

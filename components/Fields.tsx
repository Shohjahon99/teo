"use client";

import { formatMoney } from "@/lib/labels";

/**
 * Namuna matni. Placeholder sifatida ko'rsatilsa, foydalanuvchi yoza boshlashi
 * bilan yo'qoladi — shuning uchun u doimiy ravishda maydon tepasida turadi.
 */
export function Example({ children }: { children: React.ReactNode }) {
  return (
    <span className="mt-0.5 block text-xs leading-relaxed text-muted">
      (masalan: {children})
    </span>
  );
}

export function TextField({
  label,
  value,
  onChange,
  hint,
  example,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  example?: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {example ? <Example>{example}</Example> : null}
      <input
        className="field-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  hint,
  example,
  rows = 4,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  example?: React.ReactNode;
  rows?: number;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {example ? <Example>{example}</Example> : null}
      <textarea
        className="field-textarea"
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  hint,
  suffix,
  money,
  step,
  example,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint?: string;
  suffix?: string;
  money?: boolean;
  step?: number;
  example?: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {example ? <Example>{example}</Example> : null}
      <div className="relative">
        <input
          className="field-input"
          type="number"
          inputMode="decimal"
          step={step ?? "any"}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            onChange(Number.isFinite(parsed) ? parsed : 0);
          }}
          style={suffix ? { paddingRight: "3.5rem" } : undefined}
        />
        {suffix ? (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted pointer-events-none">
            {suffix}
          </span>
        ) : null}
      </div>
      {money && value > 0 ? (
        <span className="field-hint tabular-nums">
          {formatMoney(value)} so&apos;m
        </span>
      ) : hint ? (
        <span className="field-hint">{hint}</span>
      ) : null}
    </label>
  );
}

export function CheckboxField({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  hint?: React.ReactNode;
}) {
  return (
    <label className="flex items-start gap-2.5 cursor-pointer">
      <input
        type="checkbox"
        className="mt-1 h-4 w-4 accent-[var(--color-brand,#0f766e)]"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        <span className="field-label !mb-0">{label}</span>
        {hint ? <span className="field-hint">{hint}</span> : null}
      </span>
    </label>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <select
        className="field-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

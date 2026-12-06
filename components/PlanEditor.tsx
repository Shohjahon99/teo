"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Field {
  key: string;
  title: string;
  text: string;
}

export default function PlanEditor({
  planId,
  fields,
}: {
  planId: string;
  fields: Field[];
}) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, f.text]))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const changed = fields.filter((f) => values[f.key] !== f.text);
  const dirty = changed.length > 0;

  // Saqlanmagan o'zgarish bilan sahifadan chiqib ketishdan ogohlantirish.
  useEffect(() => {
    if (!dirty || saving) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saving]);

  async function save() {
    setError("");
    if (fields.some((f) => values[f.key].trim() === "")) {
      setError("Bo'sh bo'lim qoldirmang — hech bo'lmasa bitta abzats yozing.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(`/api/plan/${planId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sections: Object.fromEntries(changed.map((f) => [f.key, values[f.key]])),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error ?? "Saqlab bo'lmadi.");
        setSaving(false);
        return;
      }
      router.push(`/plan/${planId}`);
      router.refresh();
    } catch {
      setError("Tarmoq xatosi. Qayta urinib ko'ring.");
      setSaving(false);
    }
  }

  return (
    <div className="mt-8 space-y-8">
      {fields.map((f) => (
        <label key={f.key} className="block">
          <span className="mb-2 block font-semibold">
            {f.title}
            {values[f.key] !== f.text ? (
              <span className="ml-2 text-xs font-normal text-amber-600">
                o&apos;zgartirildi
              </span>
            ) : null}
          </span>
          <textarea
            className="w-full rounded-lg border border-line bg-white p-4 text-black leading-relaxed"
            style={{ fontFamily: '"Times New Roman", Times, serif', fontSize: "14pt" }}
            rows={Math.min(Math.max(values[f.key].split("\n").length + 4, 8), 30)}
            value={values[f.key]}
            onChange={(e) =>
              setValues((v) => ({ ...v, [f.key]: e.target.value }))
            }
          />
        </label>
      ))}

      <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center gap-3 border-t border-line bg-white/95 px-5 py-4 backdrop-blur">
        <button
          type="button"
          className="btn-primary"
          onClick={save}
          disabled={!dirty || saving}
        >
          {saving ? "Saqlanmoqda…" : "Saqlash"}
        </button>
        <button
          type="button"
          className="btn-ghost"
          disabled={saving}
          onClick={() => router.push(`/plan/${planId}`)}
        >
          Bekor qilish
        </button>
        <span className="text-sm text-muted">
          {dirty
            ? `${changed.length} ta bo'lim o'zgartirildi`
            : "O'zgarish yo'q"}
        </span>
        {error ? <span className="w-full text-sm text-red-600">{error}</span> : null}
      </div>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Script } from "@/lib/types";

/** O'zbek hujjatini lotin ↔ kirill yozuviga bir tugma bilan o'tkazish. */
export default function ScriptSwitch({
  planId,
  script,
}: {
  planId: string;
  script: Script;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function choose(next: Script) {
    if (next === script || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/plan/${planId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script: next }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Saqlab bo'lmadi.");
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Saqlab bo'lmadi.");
    } finally {
      setBusy(false);
    }
  }

  const options: { value: Script; label: string }[] = [
    { value: "latin", label: "Lotin" },
    { value: "cyrillic", label: "Кирилл" },
  ];

  return (
    <div className="flex items-center gap-2">
      <span className="text-muted">Yozuv:</span>
      <div
        role="radiogroup"
        aria-label="Hujjat yozuvi"
        className="inline-flex overflow-hidden rounded-md border border-line"
      >
        {options.map((o) => {
          const active = o.value === script;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={busy}
              onClick={() => choose(o.value)}
              className={`px-3 py-1 text-sm font-semibold transition-colors ${
                active ? "bg-brand text-white" : "bg-transparent hover:bg-surface"
              } disabled:opacity-60`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {error ? <span className="text-red-600">{error}</span> : null}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

function useReview(planId: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(action: string, extra: object = {}) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/review/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, ...extra }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.ok) router.refresh();
      else setError(data.error || "Xatolik yuz berdi");
    } catch {
      setError("Serverga ulanib bo'lmadi");
    }
    setBusy(false);
  }
  return { busy, error, send };
}

export function ResubmitButton({ planId }: { planId: string }) {
  const { busy, error, send } = useReview(planId);
  return (
    <>
      <button type="button" className="btn-primary" disabled={busy} onClick={() => void send("resubmit")}>
        {busy ? "Yuborilmoqda…" : "Qayta tekshiruvga yuborish"}
      </button>
      {error ? <p role="alert" className="mt-2 text-sm text-red-600">{error}</p> : null}
    </>
  );
}

/** Mutaxassis qarori. `hash` — aynan ko'rilgan mazmun. */
export function DecisionForm({ planId, hash }: { planId: string; hash: string }) {
  const { busy, error, send } = useReview(planId);
  const [note, setNote] = useState("");
  return (
    <div className="mt-3">
      <label className="block">
        <span className="field-label">Mijozga izoh (tasdiqlashda ixtiyoriy)</span>
        <textarea
          className="field-input min-h-28"
          maxLength={2000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-primary" disabled={busy} onClick={() => void send("approved", { note, hash })}>
          Tasdiqlash
        </button>
        <button type="button" className="btn-ghost" disabled={busy || !note.trim()} onClick={() => void send("returned", { note, hash })}>
          Matnni tuzatishga qaytarish
        </button>
        <button type="button" className="btn-ghost" disabled={busy || !note.trim()} onClick={() => void send("redo", { note, hash })}>
          Raqamlarni tuzatishga qaytarish
        </button>
      </div>
      <p className="mt-2 text-sm text-muted">
        Matnni o&apos;zingiz ham &quot;Tahrirlash&quot; orqali to&apos;g&apos;rilashingiz mumkin. Raqam yoki
        jadval xato bo&apos;lsa, mijoz ma&apos;lumotni tuzatib, hujjatni bepul qayta yaratadi.
      </p>
      {error ? <p role="alert" className="mt-2 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}

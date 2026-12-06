"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";

const KINDS = [
  { value: "suggestion", label: "Taklif" },
  { value: "bug", label: "Kamchilik" },
  { value: "problem", label: "Muammo" },
] as const;

type Status = "idle" | "sending" | "sent" | "error";

/** Taklif, kamchilik yoki muammo haqida xabar — Telegram botga yuboriladi. */
export default function FeedbackForm() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<string>("suggestion");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < 5) {
      setStatus("error");
      setError("Iltimos, xabarni batafsilroq yozing.");
      return;
    }
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, message, name, contact, website, page: pathname }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Xabar yuborilmadi");
      setStatus("sent");
      setMessage("");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Xabar yuborilmadi");
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setStatus("idle");
        }}
        className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-ink hover:border-brand hover:text-brand transition-colors"
      >
        <span aria-hidden>💬</span> Taklif yoki muammo yozish
      </button>
    );
  }

  if (status === "sent") {
    return (
      <div className="rounded-xl border border-line bg-white p-4 text-sm">
        <p className="font-semibold text-ink">Rahmat! Xabaringiz yuborildi.</p>
        <p className="mt-1 text-muted">Taklif va izohlaringiz platformani yaxshilashga yordam beradi.</p>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setStatus("idle");
          }}
          className="mt-3 text-sm font-semibold text-brand hover:underline"
        >
          Yopish
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-line bg-white p-4 text-sm max-w-xl">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-ink">Taklif yoki muammo haqida yozing</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-muted hover:text-ink"
          aria-label="Yopish"
        >
          ✕
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Xabar turi">
        {KINDS.map((k) => (
          <button
            key={k.value}
            type="button"
            role="radio"
            aria-checked={kind === k.value}
            onClick={() => setKind(k.value)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              kind === k.value
                ? "border-brand bg-brand-soft text-brand"
                : "border-line text-muted hover:text-ink"
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>

      <label className="mt-3 block">
        <span className="field-label">Xabar</span>
        <textarea
          className="field-input"
          rows={4}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Nima yoqmadi, nima yetishmayapti yoki qanday xato chiqdi?"
          required
        />
      </label>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">Ismingiz (ixtiyoriy)</span>
          <input
            className="field-input"
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="field-label">Telefon yoki Telegram (ixtiyoriy)</span>
          <input
            className="field-input"
            maxLength={100}
            value={contact}
            onChange={(e) => setContact(e.target.value)}
          />
        </label>
      </div>

      {/* Botlarga qarshi yashirin maydon */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden
      />

      {status === "error" && error ? <p className="mt-3 text-red-600">{error}</p> : null}

      <button type="submit" disabled={status === "sending"} className="btn-primary mt-4 disabled:opacity-60">
        {status === "sending" ? "Yuborilmoqda…" : "Yuborish"}
      </button>
    </form>
  );
}

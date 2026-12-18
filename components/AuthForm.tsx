"use client";

import Link from "next/link";
import { useState } from "react";

type Mode = "register" | "login";

/** Ro'yxatdan o'tish / kirish. Muvaffaqiyatli bo'lsa `onSuccess` chaqiriladi. */
export default function AuthForm({
  onSuccess,
  initialMode = "login",
}: {
  onSuccess: () => void;
  initialMode?: Mode;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+998 ");
  const [password, setPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const registering = mode === "register";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, password, terms }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Xatolik yuz berdi");
      onSuccess();
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Serverga ulanib bo'lmadi"
          : err instanceof Error
            ? err.message
            : "Xatolik yuz berdi"
      );
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="mb-6 grid grid-cols-2 rounded-lg bg-surface p-1 text-sm font-semibold">
        {(["login", "register"] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => {
              setMode(value);
              setError("");
            }}
            className={`rounded-md py-2 ${mode === value ? "bg-white shadow-sm" : "text-muted"}`}
          >
            {value === "login" ? "Kirish" : "Ro'yxatdan o'tish"}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4">
        {registering ? (
          <label className="block">
            <span className="field-label">Ismingiz</span>
            <input
              className="field-input"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        ) : null}
        <label className="block">
          <span className="field-label">Telefon raqami</span>
          <input
            className="field-input"
            type="tel"
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="field-label">Parol</span>
          <input
            className="field-input"
            type="password"
            autoComplete={registering ? "new-password" : "current-password"}
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <span className="field-hint block">
            {registering
              ? "Kamida 8 ta belgi"
              : "Parolni unutdingizmi? Sayt pastidagi raqamga qo'ng'iroq qiling."}
          </span>
        </label>
        {registering ? (
          <label className="flex items-start gap-2.5 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={terms}
              onChange={(e) => setTerms(e.target.checked)}
            />
            <span>
              <Link href="/oferta" target="_blank" className="font-semibold text-brand underline">
                Oferta
              </Link>{" "}
              va{" "}
              <Link href="/maxfiylik" target="_blank" className="font-semibold text-brand underline">
                maxfiylik siyosati
              </Link>{" "}
              bilan tanishdim, shaxsiy ma&apos;lumotlarim qayta ishlanishiga roziman
            </span>
          </label>
        ) : null}
        {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
        <button className="btn-primary w-full" disabled={busy || (registering && !terms)}>
          {busy ? "Kuting…" : registering ? "Ro'yxatdan o'tish" : "Kirish"}
        </button>
      </form>
    </div>
  );
}

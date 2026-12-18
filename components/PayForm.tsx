"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatMoney } from "@/lib/labels";

const group = (value: string) =>
  value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
const monthYear = (value: string) =>
  value.replace(/\D/g, "").slice(0, 4).replace(/^(\d{2})(\d)/, "$1/$2");

/** Uzcard/Humo to'lovi: karta, keyin SMS-kod. Karta ma'lumoti hech qayerda saqlanmaydi. */
export default function PayForm({
  planId,
  product,
  price,
}: {
  planId: string;
  product: "doc" | "expert" | "ready";
  price: number;
}) {
  const router = useRouter();
  const [step, setStep] = useState<"card" | "code">("card");
  const [card, setCard] = useState("");
  const [expiry, setExpiry] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  async function send(action: "start" | "confirm" | "check") {
    setBusy(true);
    setError("");
    setNote("");
    const body =
      action === "start"
        ? { planId, product, price, card, expiry }
        : action === "confirm"
          ? { planId, product, otp }
          : { planId, product };
    try {
      const res = await fetch(`/api/pay/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; paid?: boolean };
      if (!res.ok) throw new Error(data.error || "Xatolik yuz berdi");
      if (data.paid) {
        setNote("To'lov qabul qilindi. Sahifa yangilanmoqda…");
        router.refresh();
      } else if (action === "start") {
        setCard("");
        setExpiry("");
        setOtp("");
        setStep("code");
      } else {
        setNote("Bu hujjat uchun o'tgan to'lov topilmadi.");
        setStep("card");
      }
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Aloqa uzildi. Qayta to'lashdan oldin \"Holatni tekshirish\" tugmasini bosing."
          : err instanceof Error
            ? err.message
            : "Xatolik yuz berdi"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="mt-5 max-w-md space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void send(step === "card" ? "start" : "confirm");
      }}
    >
      {step === "card" ? (
        <>
          <label className="block">
            <span className="field-label">Uzcard yoki Humo karta raqami</span>
            <input
              className="field-input tabular-nums"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="0000 0000 0000 0000"
              required
              value={card}
              onChange={(e) => setCard(group(e.target.value))}
            />
          </label>
          <label className="block">
            <span className="field-label">Amal qilish muddati (oy/yil)</span>
            <input
              className="field-input tabular-nums"
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="05/28"
              required
              value={expiry}
              onChange={(e) => setExpiry(monthYear(e.target.value))}
            />
          </label>
        </>
      ) : (
        <label className="block">
          <span className="field-label">Kartaga ulangan raqamga kelgan SMS-kod</span>
          <input
            className="field-input tabular-nums"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          />
        </label>
      )}
      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
      {note ? <p role="status" className="text-sm text-brand">{note}</p> : null}
      <button className="btn-primary w-full" disabled={busy}>
        {busy ? "Kuting…" : step === "card" ? "SMS-kod olish" : `${formatMoney(price)} so'm to'lash`}
      </button>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-brand">
        {step === "code" ? (
          <button
            type="button"
            disabled={busy}
            className="hover:underline"
            onClick={() => {
              setStep("card");
              setError("");
            }}
          >
            Boshqa karta
          </button>
        ) : null}
        <button
          type="button"
          disabled={busy}
          className="hover:underline"
          onClick={() => void send("check")}
        >
          Holatni tekshirish
        </button>
      </div>
      <p className="text-xs leading-relaxed text-muted">
        To&apos;lov ATMOS tizimi orqali o&apos;tadi. Karta ma&apos;lumotlari saytda
        saqlanmaydi. To&apos;lash bilan{" "}
        <Link href="/oferta" target="_blank" className="underline">
          oferta
        </Link>{" "}
        shartlarini qabul qilasiz.
      </p>
    </form>
  );
}

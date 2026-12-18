"use client";

import { useState } from "react";
import { useAdmin } from "./useAdmin";

export default function CodeForm() {
  const { busy, error, send } = useAdmin();
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  return (
    <form
      className="mt-6 space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!sent) {
          if (await send("code")) setSent(true);
        } else if (await send("verify", { code })) {
          window.location.replace("/admin");
        }
      }}
    >
      {sent ? (
        <label className="block">
          <span className="field-label">Telegram&apos;ga kelgan 6 xonali kod</span>
          <input
            className="field-input tabular-nums"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
        </label>
      ) : null}
      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
      <button className="btn-primary w-full" disabled={busy}>
        {busy ? "Kuting…" : sent ? "Kirish" : "Kodni Telegram'ga yuborish"}
      </button>
      {sent ? (
        <button
          type="button"
          disabled={busy}
          className="text-sm font-semibold text-brand hover:underline"
          onClick={() => void send("code")}
        >
          Kodni qayta yuborish
        </button>
      ) : null}
    </form>
  );
}

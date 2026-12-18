"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Admin so'rovi: muvaffaqiyatli bo'lsa javobni qaytaradi va sahifani yangilaydi. */
export function useAdmin() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(action: string, body: object = {}): Promise<Record<string, unknown> | null> {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        setError(String(data.error ?? "Xatolik yuz berdi"));
        return null;
      }
      router.refresh();
      return data;
    } catch {
      setError("Serverga ulanib bo'lmadi");
      return null;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, send };
}

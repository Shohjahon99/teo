"use client";

import ConfirmButton from "./ConfirmButton";
import { useAdmin } from "./useAdmin";

export default function PlanActions({
  planId,
  canOpen,
  canExpert,
}: {
  planId: string;
  canOpen: boolean;
  canExpert: boolean;
}) {
  const { busy, error, send } = useAdmin();
  const style = "text-[0.8125rem] font-semibold text-brand hover:underline disabled:opacity-50";
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 md:flex-col md:items-end">
      {canOpen ? (
        <ConfirmButton
          title="To'lovsiz ochilsinmi?"
          text="Mijoz hujjatni bepul yuklab oladi. Bu amalni qaytarib bo'lmaydi."
          confirm="Ochish"
          className={style}
          disabled={busy}
          onConfirm={() => void send("plan", { planId, product: "doc" })}
        >
          To&apos;lovsiz ochish
        </ConfirmButton>
      ) : null}
      {canExpert ? (
        <ConfirmButton
          title="Tekshiruvga qo'shilsinmi?"
          text="Hujjat mijozga ochiladi va mutaxassis navbatiga tushadi. Masalan, mijoz naqd to'lagan bo'lsa."
          confirm="Navbatga qo'shish"
          className={style}
          disabled={busy}
          onConfirm={() => void send("plan", { planId, product: "expert" })}
        >
          Tekshiruvga qo&apos;shish
        </ConfirmButton>
      ) : null}
      {error ? <span role="alert" className="text-sm text-red-700">{error}</span> : null}
    </div>
  );
}

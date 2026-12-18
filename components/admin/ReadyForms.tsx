"use client";

import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/lib/labels";
import ConfirmButton from "./ConfirmButton";
import { useAdmin } from "./useAdmin";

/** Admin o'z hujjatlaridan birini tanlab, yashirin holatda qo'shadi. */
export function AddReady({ plans, chosen }: { plans: { id: string; title: string }[]; chosen: string }) {
  const { busy, error, send } = useAdmin();
  const [planId, setPlanId] = useState(chosen);
  return (
    <div className="px-5 pb-5 pt-2">
      <p className="text-sm leading-relaxed text-muted">
        Faqat o&apos;z hisobingizda yaratgan hujjatlar chiqadi, mijozlarnikini e&apos;lon qilib bo&apos;lmaydi.
        Tashkilot, rahbar nomi va rekvizitlar nusxadan olib tashlanadi. Avval yashirin qo&apos;shiladi.
      </p>
      {plans.length ? (
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void send("ready", { op: "add", planId });
          }}
        >
          <select
            aria-label="Hujjat"
            className="field-select"
            required
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
          >
            <option value="">Hujjatni tanlang</option>
            {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.title}</option>)}
          </select>
          <button className="btn-primary shrink-0" disabled={busy || !planId}>{busy ? "Kuting…" : "Qo'shish"}</button>
        </form>
      ) : (
        <p className="mt-3 text-sm">
          Qo&apos;shilmagan hujjatingiz yo&apos;q.{" "}
          <Link href="/new" className="font-semibold text-brand hover:underline">Yangi hujjat yarating</Link>
        </p>
      )}
      {error ? <p role="alert" className="mt-3 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}

interface Item {
  id: string;
  title: string;
  text: string;
  price: number;
  visible: boolean;
}

export function ReadyForm({ item, sold }: { item: Item; sold: boolean }) {
  const { busy, error, send } = useAdmin();
  const [title, setTitle] = useState(item.title);
  const [text, setText] = useState(item.text);
  const [paid, setPaid] = useState(item.price > 0);
  const [price, setPrice] = useState(item.price);
  const [phone, setPhone] = useState("");
  const [done, setDone] = useState("");
  const value = paid ? price : 0;
  const dirty = title !== item.title || text !== item.text || value !== item.price || (paid && !price);
  async function act(op: string, message: string, extra: object = {}) {
    setDone("");
    if (await send("ready", { op, id: item.id, ...extra })) {
      setDone(message);
      return true;
    }
    return false;
  }
  return (
    <div className="p-5">
      <form
        className="grid gap-4 lg:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void act("save", "Saqlandi", { title, text, price: paid ? price || -1 : 0 });
        }}
      >
        <label className="block">
          <span className="field-label">Nomi</span>
          <input className="field-input" maxLength={100} required value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="block">
          <span className="field-label">Qisqa tavsif</span>
          <input className="field-input" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="field-label">Narxi</legend>
          {[false, true].map((option) => (
            <label
              key={String(option)}
              className={`cursor-pointer rounded-lg border px-4 py-2 text-sm font-semibold has-focus-visible:ring-4 has-focus-visible:ring-brand/20 ${
                paid === option ? "border-brand bg-brand-soft text-brand" : "border-line"
              }`}
            >
              <input type="radio" className="sr-only" name={`narx-${item.id}`} checked={paid === option} onChange={() => setPaid(option)} />
              {option ? "Pullik" : "Bepul"}
            </label>
          ))}
          {paid ? (
            <span className="relative w-44">
              <input
                aria-label="Narx, so'm"
                className="field-input !pr-14"
                inputMode="numeric"
                placeholder="29 000"
                required
                value={price ? formatMoney(price) : ""}
                onChange={(e) => setPrice(Number(e.target.value.replace(/\D/g, "").slice(0, 8)))}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted">so&apos;m</span>
            </span>
          ) : null}
        </fieldset>
        <div className="flex items-end lg:justify-end">
          <button className="btn-primary" disabled={busy || !dirty}>Saqlash</button>
        </div>
      </form>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-5">
        <Link href={`/tayyor/${item.id}`} target="_blank" className="btn-small">Ko&apos;rib chiqish ↗</Link>
        <ConfirmButton
          title={item.visible ? "Saytdan olinsinmi?" : "Saytga chiqarilsinmi?"}
          text={
            item.visible
              ? "Bosh sahifada ko'rinmaydi. Sotib olganlar yuklab olishda davom etadi."
              : `Hamma ${item.price ? `${formatMoney(item.price)} so'mga sotib olishi` : "bepul yuklab olishi"} mumkin bo'ladi. Avval "Ko'rib chiqish" orqali Word faylini ochib, matnda odam yoki tashkilot nomi qolmaganini tekshiring.`
          }
          confirm={item.visible ? "Saytdan olish" : "Tekshirdim, chiqarish"}
          disabled={busy || dirty}
          onConfirm={() => void act("visible", item.visible ? "Saytdan olindi" : "Saytga chiqdi")}
        >
          {item.visible ? "Saytdan olish" : "Saytga chiqarish"}
        </ConfirmButton>
        <ConfirmButton
          title="Asl hujjatdan yangilansinmi?"
          text="Asl hujjatga kiritgan tuzatishlaringiz shu nusxaga o'tadi. Yangi matnni tekshirishingiz uchun reja vaqtincha saytdan olinadi."
          confirm="Yangilash"
          disabled={busy}
          onConfirm={() => void act("refresh", "Yangilandi, endi ko'rib chiqib saytga chiqaring")}
        >
          Asl hujjatdan yangilash
        </ConfirmButton>
        {sold ? null : (
          <ConfirmButton
            title="Reja o'chirilsinmi?"
            text="Tayyor rejalar ro'yxatidan o'chadi. Asl hujjat kabinetingizda qoladi."
            confirm="O'chirish"
            danger
            disabled={busy}
            onConfirm={() => void act("delete", "")}
          >
            O&apos;chirish
          </ConfirmButton>
        )}
        {dirty ? <span className="text-sm text-muted">Avval o&apos;zgarishlarni saqlang.</span> : null}
      </div>

      {item.price ? (
        <form
          className="mt-4 flex flex-wrap items-end gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await act("grant", "Mijozga ochildi, kabinetida chiqadi", { phone })) setPhone("");
          }}
        >
          <label className="block">
            <span className="field-label">Naqd to&apos;lagan mijozga ochish</span>
            <input
              className="field-input"
              type="tel"
              placeholder="Telefon raqami"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <button className="btn-small !py-2.5" disabled={busy}>Ochish</button>
        </form>
      ) : null}
      {done ? <p role="status" className="mt-3 text-sm font-semibold text-brand">✓ {done}</p> : null}
      {error ? <p role="alert" className="mt-3 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}

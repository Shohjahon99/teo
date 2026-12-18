"use client";

import { useState } from "react";
import ConfirmButton from "./ConfirmButton";
import { useAdmin } from "./useAdmin";

export default function UserActions({
  user,
}: {
  user: { phone: string; name: string; admin: boolean; blocked: boolean; expert: boolean };
}) {
  const { busy, error, send } = useAdmin();
  const [name, setName] = useState(user.name);
  const [password, setPassword] = useState("");
  const [done, setDone] = useState("");
  async function act(change: string, message: string, extra: object = {}) {
    setDone("");
    const data = await send("user", { phone: user.phone, change, ...extra });
    if (data) setDone(message);
    return data;
  }
  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void act("name", "Ism saqlandi", { name });
        }}
      >
        <label className="field-label" htmlFor={`name-${user.phone}`}>Ism va familiya</label>
        <div className="flex gap-2">
          <input
            id={`name-${user.phone}`}
            className="field-input"
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button className="btn-small" disabled={busy || !name.trim() || name.trim() === user.name}>Saqlash</button>
        </div>
      </form>
      <p className="field-label mt-5">Amallar</p>
      <div className="flex flex-wrap gap-2">
        <ConfirmButton
          title="Bepul hujjat berilsinmi?"
          text={`${user.name} keyingi hujjatini to'lovsiz yaratadi.`}
          confirm="Berish"
          disabled={busy}
          onConfirm={() => void act("credit", "1 ta bepul hujjat qo'shildi")}
        >
          +1 bepul hujjat
        </ConfirmButton>
        <ConfirmButton
          title={user.expert ? "Mutaxassis huquqi olinsinmi?" : "Mutaxassis qilinsinmi?"}
          text={
            user.expert
              ? `${user.name} endi tekshiruv navbatini ko'rmaydi va hujjat tasdiqlay olmaydi.`
              : `${user.name} pullik tekshiruvdagi mijozlar hujjatlarini ko'radi va ularni tasdiqlaydi.`
          }
          confirm={user.expert ? "Huquqni olish" : "Mutaxassis qilish"}
          disabled={busy}
          onConfirm={() => void act("expert", user.expert ? "Huquq olindi" : "Huquq berildi")}
        >
          {user.expert ? "Mutaxassis huquqini olish" : "Mutaxassis qilish"}
        </ConfirmButton>
        {user.admin ? null : (
          <>
            <ConfirmButton
              title="Vaqtinchalik parol berilsinmi?"
              text="Eski parol ishlamay qoladi va mijoz barcha qurilmalardan chiqadi. Avval bu haqiqatan shu mijoz ekaniga ishonch hosil qiling."
              confirm="Parol berish"
              disabled={busy}
              onConfirm={async () => {
                const data = await act("password", "");
                if (data) setPassword(String(data.password));
              }}
            >
              Vaqtinchalik parol
            </ConfirmButton>
            <ConfirmButton
              title={user.blocked ? "Blokdan chiqarilsinmi?" : "Hisob bloklansinmi?"}
              text={
                user.blocked
                  ? `${user.name} yana hisobiga kira oladi.`
                  : `${user.name} hisobiga kira olmaydi. Hujjatlari o'chmaydi, keyin blokdan chiqarish mumkin.`
              }
              confirm={user.blocked ? "Blokdan chiqarish" : "Bloklash"}
              danger={!user.blocked}
              disabled={busy}
              onConfirm={() => void act("block", user.blocked ? "Blokdan chiqarildi" : "Bloklandi")}
            >
              {user.blocked ? "Blokdan chiqarish" : "Bloklash"}
            </ConfirmButton>
          </>
        )}
      </div>
      {password ? (
        <div role="status" className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm">
          Yangi parol: <b className="select-all font-mono text-base">{password}</b>
          <p className="mt-1 text-muted">Faqat hozir ko&apos;rinadi. Mijozga telefonda ayting.</p>
        </div>
      ) : null}
      {done ? <p role="status" className="mt-3 text-sm font-semibold text-brand">✓ {done}</p> : null}
      {error ? <p role="alert" className="mt-3 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}

"use client";

import { useId, useRef, type ReactNode } from "react";

/** Bosilganda avval tushuntirish oynasi chiqadi, amal faqat tasdiqlangach bajariladi. */
export default function ConfirmButton({
  title,
  text,
  confirm,
  danger,
  disabled,
  className = "btn-small",
  onConfirm,
  children,
}: {
  title: string;
  text: string;
  confirm: string;
  danger?: boolean;
  disabled?: boolean;
  className?: string;
  onConfirm: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        className={`${className} ${danger ? "danger" : ""}`}
        onClick={() => dialog.current?.showModal()}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={id}
        className="admin-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-6 text-left text-ink shadow-xl"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <h2 id={id} className="text-lg font-bold">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => dialog.current?.close()}>
            Bekor qilish
          </button>
          <button
            type="button"
            className={`btn-primary ${danger ? "!bg-red-700" : ""}`}
            onClick={() => {
              dialog.current?.close();
              onConfirm();
            }}
          >
            {confirm}
          </button>
        </div>
      </dialog>
    </>
  );
}

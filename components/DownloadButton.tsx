"use client";

import { useId, useRef, type ReactNode } from "react";

export interface FileLink {
  href: string;
  title: string;
  text: string;
}

/**
 * "Yuklab olish" oynasi. `pay` berilsa avval to'lov chiqadi; to'langach sahifa
 * ma'lumoti yangilanadi, `pay` yo'qoladi va shu oynaning o'zida fayllar ochiladi.
 */
export default function DownloadButton({
  title,
  files,
  pay,
}: {
  title: string;
  files: FileLink[];
  pay?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  return (
    <>
      <button type="button" className="btn-primary" onClick={() => dialog.current?.showModal()}>
        Yuklab olish
        <span className="sr-only">: {title}</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={heading}
        className="admin-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl text-left text-base font-normal text-ink shadow-xl"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id={heading} className="text-lg font-bold">
              {pay ? "Yuklab olish uchun to'lang" : "Qaysi ko'rinishda?"}
            </h2>
            <button
              type="button"
              className="shrink-0 text-sm font-semibold leading-7 text-muted hover:text-ink"
              onClick={() => dialog.current?.close()}
            >
              Yopish
            </button>
          </div>
          <p className="mt-1 text-sm text-muted">{title}</p>
          {pay ?? (
            <ul className="mt-4 space-y-2.5">
              {files.map((file) => (
                <li key={file.href}>
                  <a
                    href={file.href}
                    className="block rounded-lg border border-line px-4 py-3 hover:border-brand hover:bg-brand-soft/50"
                    onClick={() => dialog.current?.close()}
                  >
                    <span className="block font-semibold">{file.title}</span>
                    <span className="text-sm text-muted">{file.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </dialog>
    </>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PlanImage } from "@/lib/types";

type Mode = "none" | "ai" | "upload";

/** Telefon suratlari katta bo'ladi: yuborishdan oldin brauzerda kichraytiriladi. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error())), "image/jpeg", 0.85)
  );
}

/** Hujjatga rasm: kerak emas, AI chizadi yoki mijoz yuklaydi. */
export default function ImagePanel({
  planId,
  images,
  max,
  aiOn,
  aiLeft,
}: {
  planId: string;
  images: PlanImage[];
  max: number;
  aiOn: boolean;
  aiLeft: number;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(images.length ? "upload" : "none");
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [inputKey, setInputKey] = useState(0);
  const [busy, setBusy] = useState<"" | "ai" | "upload" | "delete">("");
  const [error, setError] = useState("");
  const full = images.length >= max;

  async function run(kind: "ai" | "upload" | "delete", request: () => Promise<Response>) {
    setBusy(kind);
    setError("");
    try {
      const res = await request();
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Xatolik yuz berdi");
      if (kind === "upload") {
        setFile(null);
        setCaption("");
        setInputKey((key) => key + 1);
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Serverga ulanib bo'lmadi"
          : err instanceof Error && err.message
            ? err.message
            : "Xatolik yuz berdi"
      );
    } finally {
      setBusy("");
    }
  }

  const upload = () =>
    run("upload", async () => {
      let blob: Blob;
      try {
        blob = await shrink(file!);
      } catch {
        throw new Error("Bu faylni ochib bo'lmadi. JPG, PNG yoki WebP rasm tanlang.");
      }
      const form = new FormData();
      form.append("file", blob, "rasm.jpg");
      form.append("caption", caption);
      return fetch(`/api/plan/${planId}/image`, { method: "POST", body: form });
    });

  const modes: [Mode, string][] = [
    ["none", "Rasm kerak emas"],
    ...(aiOn ? ([["ai", "AI mavzuga mos rasm chizsin"]] as [Mode, string][]) : []),
    ["upload", "O'zim yuklayman"],
  ];

  return (
    <section className="mt-6 rounded-lg border border-line p-5">
      <h2 className="font-bold">Hujjatga rasm qo&apos;yish</h2>
      <p className="mt-1 text-sm text-muted">
        Ixtiyoriy. Rasm &quot;Loyiha tavsifi&quot; bo&apos;limida, Word va PDF faylda ham chiqadi.
      </p>
      {images.length ? (
        <ul className="mt-4 flex flex-wrap gap-3">
          {images.map((image, i) => (
            <li key={image.id} className="w-36">
              {/* Himoyalangan manzil: next/image optimizatori cookie yubormaydi. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/plan/${planId}/image/${image.id}`}
                alt={image.caption || `${i + 1}-rasm`}
                className="h-24 w-36 rounded-md border border-line object-cover"
              />
              <button
                type="button"
                disabled={busy !== ""}
                className="mt-1 text-sm font-semibold text-red-600 hover:underline"
                onClick={() =>
                  void run("delete", () =>
                    fetch(`/api/plan/${planId}/image/${image.id}`, { method: "DELETE" })
                  )
                }
              >
                O&apos;chirish
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {full ? (
        <p className="mt-3 text-sm text-muted">{max} ta rasm qo&apos;yildi, bu eng ko&apos;pi.</p>
      ) : (
        <>
          <fieldset className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <legend className="sr-only">Rasm turi</legend>
            {modes
              .filter(([value]) => value !== "none" || images.length === 0)
              .map(([value, label]) => (
                <label key={value} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="rasm"
                    checked={mode === value}
                    disabled={busy !== ""}
                    onChange={() => {
                      setMode(value);
                      setError("");
                    }}
                  />
                  {label}
                </label>
              ))}
          </fieldset>
          {mode === "ai" ? (
            <div className="mt-4">
              <button
                type="button"
                className="btn-primary"
                disabled={busy !== "" || aiLeft <= 0}
                onClick={() =>
                  void run("ai", () => fetch(`/api/plan/${planId}/image`, { method: "POST" }))
                }
              >
                {busy === "ai" ? "Rasm chizilmoqda, 1–2 daqiqa…" : "Rasm chizish"}
              </button>
              <p className="mt-2 text-sm text-muted">
                {aiLeft > 0 ? `Yana ${aiLeft} ta AI rasm chizish mumkin. ` : "AI rasm limiti tugadi. "}
                Rasm tagiga sun&apos;iy intellekt yaratgani yoziladi, bank uni haqiqiy surat
                deb o&apos;ylamasligi uchun.
              </p>
            </div>
          ) : null}
          {mode === "upload" ? (
            <div className="mt-4 max-w-sm space-y-3">
              <label className="block">
                <span className="field-label">Rasm fayli</span>
                <input
                  key={inputKey}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="block w-full text-sm"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <label className="block">
                <span className="field-label">Rasm izohi (ixtiyoriy)</span>
                <input
                  className="field-input"
                  maxLength={120}
                  placeholder="Masalan: sex binosi"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="btn-primary"
                disabled={!file || busy !== ""}
                onClick={() => void upload()}
              >
                {busy === "upload" ? "Yuklanmoqda…" : "Hujjatga qo'shish"}
              </button>
            </div>
          ) : null}
        </>
      )}
      {error ? <p role="alert" className="mt-3 text-sm text-red-600">{error}</p> : null}
    </section>
  );
}

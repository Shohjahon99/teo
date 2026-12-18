import Link from "next/link";
import type { ReviewView } from "@/lib/orders";
import { REVIEW_DAYS } from "@/lib/site";
import { ResubmitButton } from "./ReviewButtons";

/** Mijozga mutaxassis tekshiruvi holati. */
export default function ReviewStatus({ planId, review }: { planId: string; review: ReviewView }) {
  const [title, text] = review.movedTo
    ? ["Tekshiruv yangi hujjatga o'tkazilgan", "Bu hujjatning eski nusxasi."]
    : review.stale
      ? ["Tasdiq kuchini yo'qotgan", "Tasdiqdan keyin hujjat o'zgartirilgan. Qayta tekshiruvga yuboring."]
      : {
          pending: ["Mutaxassis tekshirmoqda", `Javob ${REVIEW_DAYS} ish kunigacha shu yerda chiqadi.`],
          returned: ["Tuzatish kerak", "Matnni tahrirlab, qayta tekshiruvga yuboring."],
          redo: ["Raqamlarni tuzatish kerak", "Ma'lumotlarni to'g'rilab, hujjatni qayta yarating. Qo'shimcha to'lov yo'q."],
          approved: ["Mutaxassis tasdiqlagan", "Tasdiq yozuvi Word va PDF fayl oxirida chiqadi. Hujjatni o'zgartirsangiz, tasdiq kuchini yo'qotadi."],
        }[review.status];
  const good = review.status === "approved" && !review.stale && !review.movedTo;
  return (
    <section
      className={`mt-6 rounded-lg border p-5 ${good ? "border-brand bg-surface" : "border-line"}`}
    >
      <h2 className="font-bold">{title}</h2>
      <p className="mt-1 text-sm text-muted">{text}</p>
      {review.note ? (
        <p className="mt-3 whitespace-pre-line text-sm">
          <b>Izoh:</b> {review.note}
        </p>
      ) : null}
      {review.by && !review.movedTo ? (
        <p className="mt-2 text-sm text-muted">
          {review.by}, {new Date(review.at!).toLocaleDateString("ru-RU", { timeZone: "Asia/Tashkent" })}
        </p>
      ) : null}
      <div className="mt-4 empty:hidden">
        {review.movedTo ? (
          <Link href={`/plan/${review.movedTo}`} className="btn-primary">Yangi hujjatni ochish</Link>
        ) : review.status === "redo" ? (
          <Link href={`/new?qayta=${planId}`} className="btn-primary">Ma&apos;lumotlarni tuzatish</Link>
        ) : review.status === "returned" || review.stale ? (
          <ResubmitButton planId={planId} />
        ) : null}
      </div>
    </section>
  );
}

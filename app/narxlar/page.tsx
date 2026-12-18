import Link from "next/link";
import { connection } from "next/server";
import PriceTag from "@/components/PriceTag";
import { paymentsOn } from "@/lib/orders";
import { prices } from "@/lib/settings";
import { CONTACT_PHONE, REVIEW_DAYS } from "@/lib/site";

export const metadata = {
  title: "Biznes-reja narxi: hujjat va mutaxassis tekshiruvi | TEO AI",
  description: "Biznes-reja yozdirish narxi: bitta hujjat yoki mutaxassis tekshiruvi bilan. Obuna yo'q, avval natijani ko'rasiz.",
  alternates: { canonical: "/narxlar" },
};
export const instant = false;

const DOC = [
  "Moliyaviy hisob-kitob: NPV, IRR, DSCR, qoplanish muddati",
  "Bank talablariga moslik tekshiruvi",
  "O'zbek (lotin, kirill) yoki rus tilida",
  "Word, PDF va Excel fayllar",
  "Matnni saytda tahrirlash, rasm qo'yish",
];
const EXPERT = [
  "Hujjat tarifidagi hamma narsa",
  "Mutaxassis matn va raqamlarni tekshiradi",
  "Kamchilik bo'lsa izoh yozadi, tuzatilganini qayta ko'radi",
  "Hujjatda mutaxassis tasdig'i",
  `Javob ${REVIEW_DAYS} ish kunigacha`,
];

function List({ items }: { items: string[] }) {
  return (
    <ul className="my-5 grow space-y-2 text-sm">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5">
          <span aria-hidden className="font-bold text-brand">✓</span>
          {item}
        </li>
      ))}
    </ul>
  );
}

export default async function PricingPage() {
  await connection();
  const on = paymentsOn();
  const now = await prices();
  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Narxlar</h1>
      <p className="mt-3 leading-relaxed">
        {now.bonus ? <b>Birinchi biznes-reja har bir foydalanuvchiga bepul. </b> : null}
        <span className="text-muted">
          {now.bonus ? "Keyingilarida avval" : "Avval"} natijani ko&apos;rasiz, yoqsa to&apos;laysiz. Obuna yo&apos;q.
        </span>
      </p>
      {on ? null : (
        <p className="mt-4 rounded-lg bg-surface px-4 py-3 text-sm font-semibold">
          Onlayn to&apos;lov hali ulanmagan: hozircha barcha hujjatlar bepul.
        </p>
      )}
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <section className="flex flex-col rounded-lg border border-line p-6">
          <h2 className="mb-2 text-lg font-bold">1 ta hujjat</h2>
          <PriceTag now={now.doc} old={now.docOld} />
          <List items={DOC} />
          <Link href="/new" className="btn-primary self-start">Hujjat tayyorlash</Link>
        </section>
        <section className="flex flex-col rounded-lg border border-brand p-6">
          <h2 className="mb-2 text-lg font-bold">Hujjat + mutaxassis</h2>
          <PriceTag now={now.expert} old={now.expertOld} />
          <List items={EXPERT} />
          {on ? (
            <Link href="/new" className="btn-primary self-start">Hujjat tayyorlash</Link>
          ) : (
            <a href={`tel:${CONTACT_PHONE.replace(/\s/g, "")}`} className="btn-ghost self-start">
              Buyurtma: {CONTACT_PHONE}
            </a>
          )}
        </section>
      </div>
      <p className="mt-5 text-sm leading-relaxed text-muted">
        {on
          ? "Mutaxassisni tayyor hujjat sahifasida buyurtma qilasiz. Hujjatga oldin to'lagan bo'lsangiz, faqat farqini to'laysiz. Uzcard va Humo, ATMOS orqali. "
          : ""}
        Mutaxassis tasdig&apos;i bank kredit berishini kafolatlamaydi.{" "}
        <Link href="/oferta" className="underline">Shartlar</Link>
      </p>
    </div>
  );
}

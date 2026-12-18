import Link from "next/link";
import DownloadButton from "@/components/DownloadButton";
import PayForm from "@/components/PayForm";
import { currentUser } from "@/lib/auth";
import { formatMoney } from "@/lib/labels";
import { paymentsOn } from "@/lib/orders";
import { readyAccess, type Ready } from "@/lib/ready";
import { CONTACT_PHONE } from "@/lib/site";

async function Pay({ item }: { item: Ready }) {
  return (
    <>
      <p className="mt-3 text-2xl font-bold">{formatMoney(item.price)} so&apos;m</p>
      <p className="mt-1 text-sm text-muted">
        Bir marta to&apos;laysiz: Word va PDF fayllar kabinetingizda qoladi.
      </p>
      {!paymentsOn() ? (
        <p className="mt-4">
          Onlayn to&apos;lov hali ulanmagan. Sotib olish uchun qo&apos;ng&apos;iroq qiling:{" "}
          <a href={`tel:${CONTACT_PHONE.replace(/\s/g, "")}`} className="whitespace-nowrap font-semibold text-brand">
            {CONTACT_PHONE}
          </a>
        </p>
      ) : (await currentUser()) ? (
        <PayForm planId={item.id} product="ready" price={item.price} />
      ) : (
        <Link href={`/kirish?next=/tayyor/${item.id}`} className="btn-primary mt-4">Kirish va to&apos;lash</Link>
      )}
    </>
  );
}

/** Tayyor rejani yuklab olish; pullik bo'lsa oynada avval to'lov chiqadi. */
export default async function ReadyDownload({ item }: { item: Ready }) {
  const open = (await readyAccess(item)) === "full";
  return (
    <DownloadButton
      title={item.title}
      files={[
        { href: `/api/tayyor/${item.id}/docx`, title: "Word (.docx)", text: "Matn va raqamlarni o'zgartirish uchun" },
        { href: `/api/tayyor/${item.id}/pdf`, title: "PDF", text: "Ko'rish va chop etish uchun" },
      ]}
      pay={open ? undefined : <Pay item={item} />}
    />
  );
}

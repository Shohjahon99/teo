import Link from "next/link";
import AdminFrame from "@/components/admin/AdminFrame";
import PricesForm from "@/components/admin/PricesForm";
import { Icon } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { paymentsOn } from "@/lib/orders";
import { prices } from "@/lib/settings";

export const metadata = { title: "Narxlar — TEO AI", robots: { index: false } };
export const instant = false;

export default async function PricesPage() {
  await requireAdmin();
  return (
    <AdminFrame title="Narxlar" hint="Saqlangan zahoti saytda chiqadi. Oldin yaratilgan hujjatlar o'z narxida qoladi.">
      {paymentsOn() ? null : (
        <p className="mb-4 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm text-amber-900">
          <Icon name="alert" />
          <span>
            <b>To&apos;lov yoqilmagan,</b> yangi hujjatlar bepul.{" "}
            <Link href="/admin/tolov-ulash" className="font-semibold underline">To&apos;lovni ulash</Link>
          </span>
        </p>
      )}
      <PricesForm value={await prices()} />
    </AdminFrame>
  );
}

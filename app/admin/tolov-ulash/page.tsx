import AdminFrame from "@/components/admin/AdminFrame";
import PaymentForm from "@/components/admin/PaymentForm";
import { Pill } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { LEGAL_NAME } from "@/lib/legal";
import { paymentsOn } from "@/lib/orders";
import { payValue } from "@/lib/pay-settings";

export const metadata = { title: "To'lovni ulash — TEO AI", robots: { index: false } };
export const instant = false;

export default async function PaymentSetupPage() {
  await requireAdmin();
  const on = paymentsOn();
  return (
    <AdminFrame
      title="To'lovni ulash"
      hint={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Pill tone={on ? "good" : "warn"}>{on ? "to'lov yoqilgan" : "to'lov o'chiq"}</Pill>
          Uzcard va Humo, ATMOS orqali
        </span>
      }
    >
      <PaymentForm
        on={on}
        hasKeys={Boolean(payValue("ATMOS_CONSUMER_KEY") && payValue("ATMOS_CONSUMER_SECRET"))}
        value={{
          ATMOS_CONSUMER_KEY: "",
          ATMOS_CONSUMER_SECRET: "",
          ATMOS_STORE_ID: payValue("ATMOS_STORE_ID"),
          LEGAL_STIR: payValue("LEGAL_STIR"),
          LEGAL_NAME: LEGAL_NAME(),
        }}
      />
    </AdminFrame>
  );
}

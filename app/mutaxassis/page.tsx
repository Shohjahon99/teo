import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AdminFrame from "@/components/admin/AdminFrame";
import { Card, Empty, Pill, type Tone } from "@/components/admin/ui";
import { shortDate } from "@/lib/admin";
import { currentAdmin, currentUser } from "@/lib/auth";
import { reviewQueue } from "@/lib/orders";
import { loadPlan } from "@/lib/store";

export const metadata = { title: "Tekshiruv navbati — TEO AI", robots: { index: false } };
export const instant = false;

const STATUS: Record<string, [string, Tone]> = {
  pending: ["Tekshirish kerak", "warn"],
  returned: ["Mijoz tuzatmoqda", "info"],
  redo: ["Mijoz raqamlarni tuzatmoqda", "info"],
  approved: ["Tasdiqlangan", "good"],
};

/** Tekshiruvlar ro'yxati: mutaxassislar va kod bilan kirgan admin uchun. */
export default async function ExpertPage() {
  const user = await currentUser();
  if (!user) redirect("/kirish?next=/mutaxassis");
  const admin = await currentAdmin();
  if (!user.expert && !admin) notFound();
  const items = await Promise.all(
    (await reviewQueue()).map(async (order) => ({ order, plan: await loadPlan(order.planId) }))
  );
  const list = (
    <Card>
      {items.length === 0 ? <Empty icon="check">Navbat bo&apos;sh, tekshiriladigan hujjat yo&apos;q.</Empty> : null}
      <ul className="divide-y divide-line">
        {items.map(({ order, plan }) => {
          const [text, tone] = STATUS[order.review?.status ?? "pending"];
          return (
            <li key={order.planId} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 px-5 py-4">
              <div className="min-w-0">
                <Link href={`/plan/${order.planId}`} className="font-semibold hover:text-brand">
                  {plan?.input.projectName ?? "Hujjat topilmadi"}
                </Link>
                <p className="mt-0.5 text-sm text-muted">
                  {order.customer} · {shortDate(order.paidAt!)}
                </p>
              </div>
              <Pill tone={tone}>{text}</Pill>
            </li>
          );
        })}
      </ul>
    </Card>
  );
  const hint = "Eng uzoq kutayotgani birinchi. Hujjatni ochib, tasdiqlang yoki izoh bilan qaytaring.";
  if (admin) return <AdminFrame title="Tekshiruv navbati" hint={hint}>{list}</AdminFrame>;
  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="text-2xl font-bold">Tekshiruv navbati</h1>
      <p className="mb-6 mt-1 text-sm text-muted">{hint}</p>
      {list}
    </div>
  );
}

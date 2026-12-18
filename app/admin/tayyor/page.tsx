import AdminFrame from "@/components/admin/AdminFrame";
import { AddReady, ReadyForm } from "@/components/admin/ReadyForms";
import { Card, Empty, Pill, first } from "@/components/admin/ui";
import { requireAdmin, shortDate } from "@/lib/admin";
import { formatMoney } from "@/lib/labels";
import { readyOrders } from "@/lib/orders";
import { allReady } from "@/lib/ready";

export const metadata = { title: "Tayyor rejalar — TEO AI", robots: { index: false } };
export const instant = false;

export default async function AdminReadyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await requireAdmin();
  const chosen = first((await searchParams).hujjat);
  const items = await Promise.all(
    (await allReady()).map(async (item) => ({
      item,
      buyers: (await readyOrders(item.id)).filter((order) => order.paidAt),
    }))
  );
  const used = new Set(items.map(({ item }) => item.plan.id));
  const plans = admin.plans
    .filter((plan) => !used.has(plan.id))
    .map((plan) => ({ id: plan.id, title: `${plan.title} (${shortDate(plan.createdAt)})` }));
  return (
    <AdminFrame
      title="Tayyor rejalar"
      hint="Bosh sahifada chiqadigan va yuklab olinadigan biznes-rejalar."
    >
      <Card title="Yangi qo'shish">
        <AddReady key={plans.length} plans={plans} chosen={plans.some((plan) => plan.id === chosen) ? chosen : ""} />
      </Card>
      {items.length ? null : (
        <Card className="mt-4">
          <Empty icon="star">Hali reja qo&apos;shilmagan. Bosh sahifada bo&apos;lim ham ko&apos;rinmaydi.</Empty>
        </Card>
      )}
      {items.map(({ item, buyers }) => (
        <Card key={item.id} className="mt-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-3.5 text-sm">
            <Pill tone={item.visible ? "good" : "muted"}>{item.visible ? "saytda ko'rinadi" : "yashirin"}</Pill>
            <span className="text-muted">Yuklangan: {formatMoney(item.downloads)}</span>
            <span className="text-muted">Xaridorlar: {buyers.length}</span>
            <span className="text-muted">
              Tushum: {formatMoney(buyers.reduce((sum, order) => sum + (order.manual ? 0 : order.price), 0))} so&apos;m
            </span>
          </div>
          <ReadyForm
            item={{ id: item.id, title: item.title, text: item.text, price: item.price, visible: item.visible }}
            sold={buyers.length > 0}
          />
        </Card>
      ))}
    </AdminFrame>
  );
}

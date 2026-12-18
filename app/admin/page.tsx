import Link from "next/link";
import AdminFrame from "@/components/admin/AdminFrame";
import DayChart from "@/components/admin/DayChart";
import { Avatar, Card, Empty, Icon, Pill, Stat } from "@/components/admin/ui";
import { allUsers, day, lastDays, monthBefore, requireAdmin, shortDate } from "@/lib/admin";
import { formatMoney } from "@/lib/labels";
import { allOrders, paymentsOn, planStatus } from "@/lib/orders";
import { listPlanIds, loadPlan } from "@/lib/store";

export const metadata = { title: "Admin panel — TEO AI", robots: { index: false } };
export const instant = false;

const more = "text-sm font-semibold text-brand hover:underline";

export default async function AdminPage() {
  await requireAdmin();
  const [users, orders, planIds] = await Promise.all([allUsers(), allOrders(), listPlanIds()]);
  const latest = await Promise.all(
    planIds.slice(0, 5).map(async (id) => {
      const plan = await loadPlan(id);
      return plan ? { plan, status: await planStatus(plan) } : null;
    })
  );

  const days = lastDays(30);
  const today = days.at(-1)!;
  const week = days.at(-7)!;
  const month = today.slice(0, 7);
  const paid = orders
    .filter((order) => order.paidAt && !order.manual)
    .map((order) => ({ day: day(order.paidAt!), price: order.price }));
  const sum = (prefix: string) =>
    paid.filter((item) => item.day.startsWith(prefix)).reduce((total, item) => total + item.price, 0);
  const created = users.flatMap((user) => user.plans.map((plan) => day(plan.createdAt)));
  const label = (date: string) => `${date.slice(8)}.${date.slice(5, 7)}`;

  const waiting = orders.filter((order) => order.product === "expert" && order.review?.status === "pending");
  const unknown = orders.filter((order) => !order.paidAt);
  const tasks = [
    waiting.length && {
      href: "/mutaxassis",
      title: `${waiting.length} ta hujjat tekshiruvni kutmoqda`,
      text: `Eng eskisi: ${shortDate(waiting.at(-1)!.paidAt!)}`,
    },
    unknown.length && {
      href: "/admin/tolovlar?holat=nomalum",
      title: `${unknown.length} ta to'lov natijasi noma'lum`,
      text: "ATMOS kabinetida pul yechilganini tekshiring",
    },
    !paymentsOn() && {
      href: "/admin/tolov-ulash",
      title: "To'lov yoqilmagan",
      text: "Yangi hujjatlar bepul. ATMOS kalitlarini kiriting",
    },
  ].filter((task) => Boolean(task)) as { href: string; title: string; text: string }[];

  return (
    <AdminFrame title="Umumiy ko'rinish" hint={`Bugun ${label(today)}.${today.slice(0, 4)}, Toshkent vaqti`}>
      <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Bugungi tushum" value={formatMoney(sum(today))} unit="so'm" note={`${paid.filter((i) => i.day === today).length} ta to'lov`} />
        <Stat label="Shu oy" value={formatMoney(sum(month))} unit="so'm" note={`O'tgan oy: ${formatMoney(sum(monthBefore(month)))}`} />
        <Stat label="Foydalanuvchilar" value={formatMoney(users.length)} note={`7 kunda +${users.filter((u) => day(u.createdAt) >= week).length}`} />
        <Stat label="Hujjatlar" value={formatMoney(planIds.length)} note={`7 kunda +${created.filter((d) => d >= week).length}`} />
      </dl>

      {tasks.length ? (
        <Card title="E'tibor talab qiladi" className="mt-4">
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {tasks.map((task) => (
              <li key={task.title}>
                <Link href={task.href} className="flex items-center gap-3.5 px-5 py-3.5 hover:bg-surface">
                  <Icon name="alert" className="size-5 text-amber-600" />
                  <span className="min-w-0 flex-1 text-sm">
                    <b className="font-semibold">{task.title}</b>
                    <span className="block text-muted">{task.text}</span>
                  </span>
                  <span className="text-muted" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Tushum, oxirgi 30 kun">
          {paid.some((item) => item.day >= days[0]) ? (
            <DayChart label="Kunlik tushum" unit="so'm" data={days.map((d) => ({ day: label(d), value: sum(d) }))} />
          ) : (
            <Empty icon="card">Bu davrda to&apos;lov bo&apos;lmagan.</Empty>
          )}
        </Card>
        <Card title="Yangi hujjatlar, oxirgi 30 kun">
          {created.some((d) => d >= days[0]) ? (
            <DayChart
              label="Kunlik yangi hujjatlar"
              unit="ta"
              data={days.map((d) => ({ day: label(d), value: created.filter((item) => item === d).length }))}
            />
          ) : (
            <Empty icon="doc">Bu davrda yangi hujjat yaratilmagan.</Empty>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="So'nggi hujjatlar" action={<Link href="/admin/hujjatlar" className={more}>Hammasi</Link>}>
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {latest.map((row) =>
              row ? (
                <li key={row.plan.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <Link href={`/plan/${row.plan.id}`} className="min-w-0 truncate font-medium hover:text-brand">
                    {row.plan.input.projectName}
                  </Link>
                  <Pill tone={row.status.tone}>{row.status.text}</Pill>
                </li>
              ) : null
            )}
          </ul>
          {latest.length ? null : <Empty icon="doc">Hujjat yo&apos;q.</Empty>}
        </Card>
        <Card title="Yangi foydalanuvchilar" action={<Link href="/admin/foydalanuvchilar" className={more}>Hammasi</Link>}>
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {users.slice(0, 5).map((user) => (
              <li key={user.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                <Avatar name={user.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{user.name}</span>
                  <span className="text-xs text-muted">+{user.phone}</span>
                </span>
                <span className="text-xs text-muted">{shortDate(user.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </AdminFrame>
  );
}

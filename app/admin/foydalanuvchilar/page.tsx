import Link from "next/link";
import AdminFrame from "@/components/admin/AdminFrame";
import UserActions from "@/components/admin/UserActions";
import { Avatar, Card, Empty, Filters, Icon, PAGE_SIZE, Pager, Pill, first, link, pageOf } from "@/components/admin/ui";
import { allUsers, requireAdmin, shortDate } from "@/lib/admin";
import type { User } from "@/lib/auth";
import { formatMoney } from "@/lib/labels";
import { allOrders } from "@/lib/orders";

export const metadata = { title: "Foydalanuvchilar — TEO AI", robots: { index: false } };
export const instant = false;

const BASE = "/admin/foydalanuvchilar";
const FILTERS: [string, string][] = [
  ["", "Hammasi"],
  ["tolagan", "To'laganlar"],
  ["mutaxassis", "Mutaxassislar"],
  ["bloklangan", "Bloklanganlar"],
];

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const search = await searchParams;
  const q = first(search.q);
  const active = FILTERS.some(([value]) => value === first(search.holat)) ? first(search.holat) : "";
  const all = await allUsers();
  const spent = new Map<string, number>();
  for (const order of await allOrders()) {
    if (order.paidAt && !order.manual) spent.set(order.userId, (spent.get(order.userId) ?? 0) + order.price);
  }
  const match: Record<string, (user: User) => boolean> = {
    "": () => true,
    tolagan: (user) => spent.has(user.id),
    mutaxassis: (user) => Boolean(user.expert),
    bloklangan: (user) => Boolean(user.blocked),
  };
  const digits = q.replace(/\D/g, "");
  const users = all.filter(
    (user) =>
      match[active](user) &&
      (!q ||
        user.name.toLowerCase().includes(q.toLowerCase()) ||
        (digits.length >= 2 && user.phone.includes(digits)))
  );
  const { page, pages } = pageOf(search.p, users.length);
  return (
    <AdminFrame title="Foydalanuvchilar" hint={`Jami ${all.length} ta hisob. Boshqarish uchun qatorni bosing.`}>
      <Card>
        <Filters base={BASE} q={q} active={active} options={FILTERS} placeholder="Ism yoki telefon" />
        <ul className="divide-y divide-line">
          {users.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((user) => (
            <li key={user.id}>
              <details>
                <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-surface/60 sm:px-5 [&::-webkit-details-marker]:hidden">
                  <Avatar name={user.name} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate font-semibold">{user.name}</span>
                      {user.admin ? <Pill tone="info">admin</Pill> : null}
                      {user.expert ? <Pill tone="good">mutaxassis</Pill> : null}
                      {user.blocked ? <Pill tone="bad">bloklangan</Pill> : null}
                    </span>
                    <span className="text-sm text-muted">+{user.phone}</span>
                  </span>
                  <span className="hidden w-24 text-right text-sm text-muted md:block">{shortDate(user.createdAt)}</span>
                  <span className="hidden w-20 text-right text-sm sm:block">{user.plans.length} hujjat</span>
                  <span className="hidden w-32 text-right text-sm font-semibold tabular-nums sm:block">
                    {formatMoney(spent.get(user.id) ?? 0)} so&apos;m
                  </span>
                  <Icon name="chevron" className="chevron size-4 text-muted transition-transform" />
                </summary>
                <div className="grid gap-6 border-t border-line bg-surface/60 px-4 py-5 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
                  <div className="text-sm">
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                      <dt className="text-muted">Ro&apos;yxatdan o&apos;tgan</dt>
                      <dd>{shortDate(user.createdAt, true)}</dd>
                      <dt className="text-muted">Jami to&apos;lagan</dt>
                      <dd>{formatMoney(spent.get(user.id) ?? 0)} so&apos;m</dd>
                      <dt className="text-muted">Bonus hujjat</dt>
                      <dd>{user.freeUsed ? "ishlatilgan" : "ishlatilmagan"}</dd>
                      <dt className="text-muted">Qo&apos;shimcha bepul</dt>
                      <dd>{user.credits ?? 0} ta</dd>
                    </dl>
                    {user.plans.length ? (
                      <>
                        <p className="mt-4 font-semibold">Hujjatlari</p>
                        <ul className="mt-1 space-y-1">
                          {user.plans.slice(0, 4).map((plan) => (
                            <li key={plan.id} className="truncate">
                              <Link href={`/plan/${plan.id}`} className="text-brand hover:underline">{plan.title}</Link>
                            </li>
                          ))}
                        </ul>
                        <Link
                          href={link("/admin/hujjatlar", { q: `+${user.phone}` })}
                          className="mt-2 inline-block font-semibold text-brand hover:underline"
                        >
                          Hammasi ({user.plans.length}) →
                        </Link>
                      </>
                    ) : null}
                  </div>
                  <UserActions
                    user={{
                      phone: user.phone,
                      name: user.name,
                      admin: Boolean(user.admin),
                      blocked: Boolean(user.blocked),
                      expert: Boolean(user.expert),
                    }}
                  />
                </div>
              </details>
            </li>
          ))}
        </ul>
        {users.length === 0 ? <Empty icon="users">Bunday foydalanuvchi topilmadi.</Empty> : null}
        <Pager page={page} pages={pages} href={(n) => link(BASE, { q, holat: active, p: n })} />
      </Card>
    </AdminFrame>
  );
}

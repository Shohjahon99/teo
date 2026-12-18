import Link from "next/link";
import AdminFrame from "@/components/admin/AdminFrame";
import { Card, Empty, Filters, PAGE_SIZE, Pager, Pill, Stat, first, link, pageOf } from "@/components/admin/ui";
import { day, monthBefore, requireAdmin, shortDate } from "@/lib/admin";
import { formatMoney } from "@/lib/labels";
import { allOrders, type Order } from "@/lib/orders";

export const metadata = { title: "To'lovlar — TEO AI", robots: { index: false } };
export const instant = false;

const BASE = "/admin/tolovlar";
const FILTERS: [string, string][] = [
  ["", "Hammasi"],
  ["bugun", "Bugun"],
  ["oy", "Shu oy"],
  ["otgan", "O'tgan oy"],
  ["qolda", "Qo'lda ochilgan"],
  ["nomalum", "Noma'lum"],
];

function State({ order }: { order: Order }) {
  if (order.manual) return <Pill tone="muted">qo&apos;lda ochilgan</Pill>;
  return order.paidAt ? <Pill tone="good">to&apos;langan</Pill> : <Pill tone="warn">natija noma&apos;lum</Pill>;
}

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const search = await searchParams;
  const q = first(search.q);
  const active = FILTERS.some(([value]) => value === first(search.holat)) ? first(search.holat) : "";
  const all = await allOrders();
  const today = day(new Date());
  const month = today.slice(0, 7);
  const isPaid = (order: Order) => Boolean(order.paidAt && !order.manual);
  const on = (order: Order, prefix: string) => isPaid(order) && day(order.paidAt!).startsWith(prefix);
  const total = (orders: Order[]) => orders.filter(isPaid).reduce((sum, order) => sum + order.price, 0);
  const count = (orders: Order[]) => `${orders.filter(isPaid).length} ta to'lov`;
  const inToday = all.filter((order) => on(order, today));
  const inMonth = all.filter((order) => on(order, month));
  const before = all.filter((order) => on(order, monthBefore(month)));

  const lists: Record<string, Order[]> = {
    "": all,
    bugun: inToday,
    oy: inMonth,
    otgan: before,
    qolda: all.filter((order) => order.manual),
    nomalum: all.filter((order) => !order.paidAt),
  };
  const digits = q.replace(/\D/g, "");
  const orders = lists[active].filter(
    (order) =>
      !q ||
      order.customer.toLowerCase().includes(q.toLowerCase()) ||
      (digits.length > 2 && `${order.customer} ${order.successTransId ?? ""}`.includes(digits))
  );
  const { page, pages } = pageOf(search.p, orders.length);

  return (
    <AdminFrame title="To'lovlar" hint="Tushumga faqat ATMOS to'lovlari kiradi. Qaytarilgan pulni ATMOS kabinetidan tekshiring.">
      <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Bugun" value={formatMoney(total(inToday))} unit="so'm" note={count(inToday)} />
        <Stat label="Shu oy" value={formatMoney(total(inMonth))} unit="so'm" note={count(inMonth)} />
        <Stat label="O'tgan oy" value={formatMoney(total(before))} unit="so'm" note={count(before)} />
        <Stat label="Jami" value={formatMoney(total(all))} unit="so'm" note={count(all)} />
      </dl>
      <Card className="mt-4">
        <Filters base={BASE} q={q} active={active} options={FILTERS} placeholder="Ism, telefon, ATMOS №" />
        {orders.length === 0 ? (
          <Empty icon="card">{q || active ? "Bunday to'lov topilmadi." : "Hali to'lov yo'q."}</Empty>
        ) : (
          <>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-surface text-xs text-muted">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Mijoz</th>
                  <th className="hidden px-3 py-2.5 font-semibold md:table-cell">Sana</th>
                  <th className="hidden px-3 py-2.5 font-semibold md:table-cell">Xizmat</th>
                  <th className="hidden px-3 py-2.5 font-semibold md:table-cell">Holat</th>
                  <th className="hidden px-3 py-2.5 font-semibold lg:table-cell">ATMOS №</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Summa, so&apos;m</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((order) => {
                  const [name, phone] = order.customer.split(", +");
                  const date = order.paidAt ? shortDate(order.paidAt, true) : "—";
                  const service = (
                    <Link href={`/${order.product === "ready" ? "tayyor" : "plan"}/${order.planId}`} className="font-medium text-brand hover:underline">
                      {order.product === "expert" ? "Mutaxassis" : order.product === "ready" ? "Tayyor reja" : "Hujjat"}
                    </Link>
                  );
                  return (
                    <tr key={`${order.planId}-${order.product}`} className="align-top hover:bg-surface/60">
                      <td className="px-5 py-3">
                        <span className="font-medium">{name}</span>
                        {phone ? <span className="block text-xs text-muted">+{phone}</span> : null}
                        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs md:hidden">
                          {service}
                          <span className="text-muted">{date}</span>
                          <State order={order} />
                        </span>
                      </td>
                      <td className="hidden whitespace-nowrap px-3 py-3 text-muted md:table-cell">{date}</td>
                      <td className="hidden px-3 py-3 md:table-cell">{service}</td>
                      <td className="hidden px-3 py-3 md:table-cell"><State order={order} /></td>
                      <td className="hidden px-3 py-3 tabular-nums text-muted lg:table-cell">
                        {order.ofdUrl ? (
                          <a href={order.ofdUrl} target="_blank" rel="noreferrer" className="text-brand hover:underline">
                            {order.successTransId ?? "chek"} ↗
                          </a>
                        ) : (
                          (order.successTransId ?? "—")
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums">
                        {order.manual ? "—" : formatMoney(order.price)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="flex justify-between gap-4 border-t border-line bg-surface px-5 py-3 text-sm">
              <span className="text-muted">Ko&apos;rsatilgan: {orders.length} ta</span>
              <b className="tabular-nums">{formatMoney(total(orders))} so&apos;m</b>
            </p>
          </>
        )}
        <Pager page={page} pages={pages} href={(n) => link(BASE, { q, holat: active, p: n })} />
      </Card>
    </AdminFrame>
  );
}

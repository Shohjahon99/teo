import Link from "next/link";
import AdminFrame from "@/components/admin/AdminFrame";
import PlanActions from "@/components/admin/PlanActions";
import { Card, Empty, Filters, PAGE_SIZE, Pager, Pill, first, link, pageOf } from "@/components/admin/ui";
import { allUsers, requireAdmin, shortDate } from "@/lib/admin";
import { planStatus } from "@/lib/orders";
import { listPlanIds, loadPlan } from "@/lib/store";

export const metadata = { title: "Hujjatlar — TEO AI", robots: { index: false } };
export const instant = false;

const BASE = "/admin/hujjatlar";
const FILTERS: [string, string][] = [
  ["", "Hammasi"],
  ["kutmoqda", "To'lov kutilmoqda"],
  ["tolangan", "To'langan"],
  ["bepul", "Bepul"],
];

async function row(id: string) {
  const plan = await loadPlan(id);
  return plan ? { plan, status: await planStatus(plan) } : null;
}
type Row = NonNullable<Awaited<ReturnType<typeof row>>>;

export default async function PlansPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await requireAdmin();
  const search = await searchParams;
  const q = first(search.q).toLowerCase();
  const active = FILTERS.some(([value]) => value === first(search.holat)) ? first(search.holat) : "";
  const users = new Map((await allUsers()).map((user) => [user.id, user]));
  const ids = await listPlanIds();

  const cut = <T,>(list: T[], page: number) => list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const exists = (item: Row | null): item is Row => item !== null;
  let found = ids.length;
  let rows: Row[];
  if (q || active) {
    // Filtrda mazmun kerak: fayllar bo'lib-bo'lib o'qiladi.
    const match: Row[] = [];
    const digits = q.replace(/\D/g, "");
    for (let i = 0; i < ids.length; i += 50) {
      for (const item of (await Promise.all(ids.slice(i, i + 50).map(row))).filter(exists)) {
        const owner = users.get(item.plan.ownerId ?? "");
        const text = [item.plan.input.projectName, item.plan.input.companyName, owner?.name].join(" ").toLowerCase();
        const state = item.status.unpaid ? "kutmoqda" : item.plan.price ? "tolangan" : "bepul";
        if (active && state !== active) continue;
        if (q && !text.includes(q) && !(digits.length > 2 && owner?.phone.includes(digits))) continue;
        match.push(item);
      }
    }
    found = match.length;
    rows = cut(match, pageOf(search.p, found).page);
  } else {
    rows = (await Promise.all(cut(ids, pageOf(search.p, found).page).map(row))).filter(exists);
  }
  const { page, pages } = pageOf(search.p, found);

  return (
    <AdminFrame title="Hujjatlar" hint={`Jami ${ids.length} ta, oxirgi o'zgargani birinchi.`}>
      <Card>
        <Filters base={BASE} q={first(search.q)} active={active} options={FILTERS} placeholder="Loyiha, mijoz, telefon" />
        <ul className="divide-y divide-line">
          {rows.map(({ plan, status }) => {
            const owner = users.get(plan.ownerId ?? "");
            return (
              <li
                key={plan.id}
                className="grid gap-x-4 gap-y-2 px-5 py-3.5 hover:bg-surface/60 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_11.5rem] md:items-center"
              >
                <div className="min-w-0">
                  <Link href={`/plan/${plan.id}`} className="font-semibold hover:text-brand">
                    {plan.input.projectName}
                  </Link>
                  <p className="text-xs text-muted">{shortDate(plan.createdAt, true)}</p>
                </div>
                <p className="min-w-0 text-sm">
                  {owner ? (
                    <>
                      <span className="block truncate">{owner.name}</span>
                      <span className="text-xs text-muted">+{owner.phone}</span>
                    </>
                  ) : (
                    <span className="text-muted">{plan.input.companyName}</span>
                  )}
                </p>
                <div className="md:justify-self-end md:text-right">
                  <Pill tone={status.tone}>{status.text}</Pill>
                  {status.unpaid || status.canExpert ? (
                    <PlanActions planId={plan.id} canOpen={status.unpaid} canExpert={status.canExpert} />
                  ) : null}
                  {plan.ownerId === admin.id ? (
                    <Link
                      href={`/admin/tayyor?hujjat=${plan.id}`}
                      className="mt-1 block text-[0.8125rem] font-semibold text-brand hover:underline"
                    >
                      Bosh sahifaga qo&apos;yish
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
        {rows.length === 0 ? (
          <Empty icon="doc">{q || active ? "Bunday hujjat topilmadi." : "Hujjat yo'q."}</Empty>
        ) : null}
        <Pager page={page} pages={pages} href={(n) => link(BASE, { q: first(search.q), holat: active, p: n })} />
      </Card>
    </AdminFrame>
  );
}

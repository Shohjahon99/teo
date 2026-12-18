import Link from "next/link";
import { redirect } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import { currentUser } from "@/lib/auth";
import { paymentsOn, planAccess, planReview, readyOf } from "@/lib/orders";
import { loadReady } from "@/lib/ready";
import { prices } from "@/lib/settings";
import { loadPlan } from "@/lib/store";

export const metadata = { title: "Kabinet — TEO AI", robots: { index: false } };
export const instant = false;

export default async function CabinetPage() {
  const user = await currentUser();
  if (!user) redirect("/kirish");
  const free = paymentsOn()
    ? ((await prices()).bonus && !user.freeUsed ? 1 : 0) + (user.credits ?? 0)
    : 0;
  const bought = (await Promise.all((await readyOf(user.id)).map(loadReady))).filter((item) => item !== null);
  const plans = await Promise.all(
    user.plans.map(async (item) => {
      const plan = await loadPlan(item.id);
      const review = plan ? await planReview(plan) : null;
      const status = !plan
        ? ""
        : (await planAccess(plan)) === "unpaid"
          ? "To'lov kutilmoqda"
          : !review
            ? ""
            : review.movedTo
              ? "Eski nusxa"
              : review.stale || review.status === "returned" || review.status === "redo"
                ? "Tuzatish kerak"
                : review.status === "pending"
                  ? "Mutaxassis tekshirmoqda"
                  : "Tasdiqlangan";
      return { ...item, status };
    })
  );

  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{user.name}</h1>
          <p className="mt-1 text-sm text-muted">+{user.phone}</p>
        </div>
        <LogoutButton />
      </div>
      {user.admin ? (
        <Link href="/admin" className="mr-5 mt-4 inline-block font-semibold text-brand hover:underline">
          Admin panel →
        </Link>
      ) : null}
      {user.expert ? (
        <Link href="/mutaxassis" className="mt-4 inline-block font-semibold text-brand hover:underline">
          Tekshiruv navbati →
        </Link>
      ) : null}
      {free ? (
        <p className="mt-6 rounded-lg bg-surface px-4 py-3 text-sm font-semibold">
          Sizda {free} ta bepul biznes-reja bor.{" "}
          <Link href="/new" className="text-brand hover:underline">Tayyorlash</Link>
        </p>
      ) : null}
      <h2 className="mt-10 text-lg font-bold">Hujjatlarim</h2>
      {plans.length === 0 ? (
        <p className="mt-3 text-muted">
          Hali hujjat yo&apos;q.{" "}
          <Link href="/new" className="font-semibold text-brand hover:underline">
            Birinchisini tayyorlang
          </Link>
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {plans.map((plan) => (
            <li key={plan.id}>
              <Link
                href={`/plan/${plan.id}`}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3.5 hover:text-brand"
              >
                <span className="font-semibold">{plan.title}</span>
                <span className="text-sm text-muted">
                  {plan.status ? (
                    <span className="mr-3 font-semibold text-brand">{plan.status}</span>
                  ) : null}
                  {new Date(plan.createdAt).toLocaleDateString("ru-RU", {
                    timeZone: "Asia/Tashkent",
                  })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {bought.length ? (
        <>
          <h2 className="mt-10 text-lg font-bold">Sotib olingan tayyor rejalar</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {bought.map((item) => (
              <li key={item.id}>
                <Link href={`/tayyor/${item.id}`} className="block py-3.5 font-semibold hover:text-brand">
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

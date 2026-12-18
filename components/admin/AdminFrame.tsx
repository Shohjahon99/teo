import Link from "next/link";
import type { ReactNode } from "react";
import { reviewQueue } from "@/lib/orders";
import ShowActive from "./ShowActive";
import { Icon, type IconName } from "./ui";

const TABS: [href: string, label: string, icon: IconName][] = [
  ["/admin", "Umumiy ko'rinish", "home"],
  ["/admin/tolovlar", "To'lovlar", "card"],
  ["/admin/hujjatlar", "Hujjatlar", "doc"],
  ["/mutaxassis", "Tekshiruv navbati", "check"],
  ["/admin/tayyor", "Tayyor rejalar", "star"],
  ["/admin/foydalanuvchilar", "Foydalanuvchilar", "users"],
  ["/admin/narxlar", "Narxlar", "tag"],
  ["/admin/tolov-ulash", "To'lovni ulash", "lock"],
  ["/admin/jurnal", "Amallar jurnali", "clock"],
];

export default async function AdminFrame({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  const waiting = (await reviewQueue()).filter((order) => order.review?.status === "pending").length;
  return (
    <div className="admin-root min-h-full bg-surface">
      <div className="mx-auto max-w-7xl px-4 sm:px-5 lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-8">
        <nav
          aria-label="Admin"
          className="no-bar relative -mx-4 flex gap-1 overflow-x-auto border-b border-line bg-white px-4 py-2 sm:-mx-5 sm:px-5 lg:sticky lg:top-0 lg:mx-0 lg:h-fit lg:flex-col lg:overflow-visible lg:border-0 lg:bg-transparent lg:px-0 lg:py-8"
        >
          {TABS.map(([href, label, icon]) => {
            const on = label === title;
            return (
              <Link
                key={href}
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  on ? "bg-brand-soft text-brand" : "text-muted hover:bg-slate-100 hover:text-ink"
                }`}
              >
                <Icon name={icon} className="size-[1.125rem]" />
                {label}
                {href === "/mutaxassis" && waiting ? (
                  <span className="ml-auto rounded-full bg-amber-100 px-2 text-xs font-bold leading-5 text-amber-900">
                    {waiting}
                    <span className="sr-only"> ta kutmoqda</span>
                  </span>
                ) : null}
              </Link>
            );
          })}
          <ShowActive />
        </nav>
        <div className="min-w-0 py-6 lg:py-8">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {hint ? <div className="mt-1 text-sm text-muted">{hint}</div> : null}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

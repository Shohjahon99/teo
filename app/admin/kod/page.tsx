import { notFound, redirect } from "next/navigation";
import CodeForm from "@/components/admin/CodeForm";
import { Icon } from "@/components/admin/ui";
import { currentAdmin, currentUser } from "@/lib/auth";

export const metadata = { title: "Admin panel — TEO AI", robots: { index: false } };
export const instant = false;

export default async function AdminCodePage() {
  if (await currentAdmin()) redirect("/admin");
  const user = await currentUser();
  if (!user) redirect("/kirish?next=/admin");
  if (!user.admin) notFound();
  return (
    <div className="admin-root px-5 py-16">
      <div className="mx-auto max-w-sm rounded-xl border border-line bg-white p-7">
      <span className="mb-4 flex size-11 items-center justify-center rounded-full bg-brand-soft text-brand">
        <Icon name="lock" />
      </span>
      <h1 className="text-2xl font-bold">Admin panel</h1>
      <p className="mt-2 text-sm text-muted">
        Xavfsizlik uchun Telegram&apos;ga keladigan kodni kiriting. Kirish 12 soat amal qiladi.
      </p>
      <CodeForm />
      </div>
    </div>
  );
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PlanEditor from "@/components/PlanEditor";
import { t } from "@/lib/labels";
import { planAccess, planApproval } from "@/lib/orders";
import { SECTION_KEYS } from "@/lib/prompt";
import { loadPlan } from "@/lib/store";

export const metadata = {
  title: "Hujjatni tahrirlash — TEO AI",
};

export const instant = false;

// Matn bo'limi → hujjatdagi sarlavha yorlig'i.
const HEADING_KEY: Record<string, string> = {
  investmentCommentary: "investmentPlan",
  financialCommentary: "financialPlan",
  efficiencyCommentary: "efficiency",
};

export default async function EditPlanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const plan = await loadPlan(id);
  if (!plan) notFound();
  // Kirmagan, begona yoki to'lanmagan holatni hujjat sahifasining o'zi hal qiladi.
  if ((await planAccess(plan)) !== "full") redirect(`/plan/${plan.id}`);

  const L = t(plan.input.language);
  const fields = SECTION_KEYS.map((key) => ({
    key,
    title: (L[HEADING_KEY[key] ?? key] ?? key).replace(/^\d+\.\s*/, ""),
    text: plan.sections[key] ?? "",
  }));

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <div className="border-b border-line pb-6">
        <Link
          href={`/plan/${plan.id}`}
          className="text-sm font-semibold text-brand hover:underline"
        >
          ← Hujjatga qaytish
        </Link>
        <h1 className="mt-3 text-2xl font-bold">Hujjatni tahrirlash</h1>
        <p className="mt-1 text-sm text-muted">
          {plan.input.projectName} · {plan.input.companyName}
        </p>
        <p className="mt-3 text-sm text-muted">
          Bo&apos;limlar matnini xohlagancha o&apos;zgartiring. Abzatslarni bo&apos;sh
          qator bilan ajrating. Jadval va raqamlar kiritilgan ma&apos;lumotlardan
          hisoblanadi — ularni o&apos;zgartirish uchun yangi hujjat tayyorlang.
        </p>
      </div>
      {(await planApproval(plan)) ? (
        <p className="mt-5 rounded-lg bg-surface px-4 py-3 text-sm font-semibold">
          Hujjat mutaxassis tomonidan tasdiqlangan. O&apos;zgartirsangiz, tasdiq kuchini
          yo&apos;qotadi va qayta tekshiruv kerak bo&apos;ladi.
        </p>
      ) : null}
      <PlanEditor planId={plan.id} fields={fields} />
    </div>
  );
}

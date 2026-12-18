import { Suspense } from "react";
import Wizard from "@/components/Wizard";
import { currentUser } from "@/lib/auth";
import { canRedo } from "@/lib/orders";
import { loadPlan } from "@/lib/store";
import { findTemplate } from "@/lib/templates";

export const metadata = {
  title: "Biznes-reja yaratish: onlayn forma | TEO AI",
  description:
    "Loyiha ma'lumotlarini 6 bosqichli formaga kiriting: moliyaviy hisob-kitob va biznes-reja matni avtomatik tayyorlanadi.",
  alternates: { canonical: "/new" },
};

type Search = Promise<{ namuna?: string | string[]; qayta?: string | string[] }>;

/**
 * /new?namuna=non-sexi — katalogdagi namuna bilan ochiladi.
 * /new?qayta=<hujjat> — mutaxassis raqamlarni tuzatishni so'ragan hujjat.
 */
async function WizardFromTemplate({ searchParams }: { searchParams: Search }) {
  const { namuna, qayta } = await searchParams;
  if (typeof qayta === "string" && /^[a-f0-9-]{36}$/i.test(qayta)) {
    const user = await currentUser();
    const plan = user && (await canRedo(qayta, user.id)) ? await loadPlan(qayta) : null;
    if (plan) return <Wizard key={qayta} template={plan.input} replaces={plan.id} />;
  }
  const template = findTemplate(typeof namuna === "string" ? namuna : undefined);
  return (
    <Wizard
      key={template?.slug ?? "blank"}
      template={template?.input}
      templateTitle={template?.title}
    />
  );
}

export default function NewPlanPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <Suspense fallback={<p className="py-24 text-center text-muted">Yuklanmoqda...</p>}>
        <WizardFromTemplate searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

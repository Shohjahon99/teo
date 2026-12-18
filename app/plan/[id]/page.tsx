import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import CopyLinkButton from "@/components/CopyLinkButton";
import DocPaper from "@/components/DocPaper";
import DownloadButton from "@/components/DownloadButton";
import ImagePanel from "@/components/ImagePanel";
import PlanOffers, { type Offer } from "@/components/PlanOffers";
import { DecisionForm } from "@/components/ReviewButtons";
import ReviewStatus from "@/components/ReviewStatus";
import { ReadinessPanel } from "@/components/ReadinessPanel";
import ScriptSwitch from "@/components/ScriptSwitch";
import { buildDocument } from "@/lib/document";
import { MAX_AI_IMAGES, MAX_IMAGES, aiImagesOn } from "@/lib/images";
import { currentUser } from "@/lib/auth";
import { t } from "@/lib/labels";
import { amountDue, contentHash, planAccess, planApproval, planReview } from "@/lib/orders";
import { prices } from "@/lib/settings";
import { REVIEW_DAYS } from "@/lib/site";
import { loadPlan } from "@/lib/store";

export const metadata = {
  title: "Tayyor hujjat — TEO AI",
  robots: { index: false, follow: false },
};

// Hujjat diskdan o'qiladi va har bir id uchun o'ziga xos — prerender qilinmaydi.
export const instant = false;

export default async function PlanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const plan = await loadPlan(id);
  if (!plan) notFound();
  const access = await planAccess(plan);
  if (access === "login") redirect(`/kirish?next=/plan/${plan.id}`);
  if (access === "denied") notFound();
  const unpaid = access === "unpaid";

  // To'lanmagan hujjatning qolgan qismi brauzerga umuman yuborilmaydi.
  const allBlocks = buildDocument(plan, await planApproval(plan));
  const headings = allBlocks.flatMap((b, i) => (b.kind === "heading" ? [i] : []));
  const blocks = unpaid ? allBlocks.slice(0, headings[2] ?? 4) : allBlocks;
  const L = t(plan.input.language);
  const locale = plan.input.language === "ru" ? "ru-RU" : "uz-UZ";

  const review = await planReview(plan);
  const viewer = await currentUser();
  const isOwner = Boolean(plan.ownerId) && viewer?.id === plan.ownerId;
  const now = await prices();
  const [docDue, expertDue] = isOwner
    ? await Promise.all([amountDue(plan, "doc"), amountDue(plan, "expert")])
    : [0, 0];
  const offers: Offer[] = [
    ...(docDue
      ? [{
          product: "doc" as const,
          title: "To'liq hujjat",
          text: "Barcha bo'limlar, tahrirlash, Word, PDF va Excel.",
          price: docDue,
          old: now.docOld,
        }]
      : []),
    ...(expertDue
      ? [{
          product: "expert" as const,
          title: docDue ? "To'liq hujjat + mutaxassis" : "Mutaxassis tekshiruvi",
          text: `Mutaxassis ${REVIEW_DAYS} ish kunigacha tekshirib, izoh yozadi va tasdiqlaydi. Bank qarorini kafolatlamaydi.`,
          price: expertDue,
          old: now.expertOld,
        }]
      : []),
  ];

  const download = (
    <DownloadButton
      key="yuklash"
      title={plan.input.projectName}
      files={[
        { href: `/api/export/docx/${plan.id}`, title: "Word (.docx)", text: "Matnni o'zgartirish uchun" },
        { href: `/api/export/pdf/${plan.id}`, title: "PDF", text: "Ko'rish va chop etish uchun" },
        { href: `/api/export/xlsx/${plan.id}`, title: "Excel (.xlsx)", text: "Moliyaviy hisob-kitoblar" },
      ]}
      pay={unpaid ? <PlanOffers planId={plan.id} offers={offers} /> : undefined}
    />
  );

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="text-2xl font-bold">{plan.input.projectName}</h1>
          <p className="mt-1 text-sm text-muted">
            {plan.input.companyName} · {L.generatedOn}:{" "}
            {new Date(plan.createdAt).toLocaleDateString(locale)}
            {plan.updatedAt ? (
              <>
                {" "}
                · Tahrirlangan:{" "}
                {new Date(plan.updatedAt).toLocaleDateString(locale)}
              </>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {unpaid ? null : (
            <Link key="tahrir" className="btn-ghost" href={`/plan/${plan.id}/edit`}>
              Tahrirlash
            </Link>
          )}
          {download}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-lg bg-surface px-4 py-3 text-sm">
        <span className="text-muted">
          {plan.ownerId
            ? "Hujjat kabinetingizda saqlanadi."
            : "Shu havolani saqlab qo'ysangiz, hujjatga keyin ham qaytishingiz mumkin:"}
        </span>
        {plan.ownerId ? null : <CopyLinkButton />}
        {plan.input.language === "uz" && !unpaid ? (
          <ScriptSwitch
            planId={plan.id}
            script={plan.input.script === "cyrillic" ? "cyrillic" : "latin"}
          />
        ) : null}
        <Link href="/new" className="ml-auto font-semibold text-brand hover:underline">
          Yangi hujjat tayyorlash
        </Link>
      </div>

      {plan.readiness && plan.readiness.length > 0 ? (
        <div className="mt-6">
          <ReadinessPanel results={plan.readiness} fixes={plan.fixes} />
        </div>
      ) : null}

      {review && isOwner ? <ReviewStatus planId={plan.id} review={review} /> : null}
      {review && viewer?.expert && !review.movedTo ? (
        <section className="mt-6 rounded-lg border border-brand p-5">
          <h2 className="font-bold">Mutaxassis qarori</h2>
          {review.note ? (
            <p className="mt-2 whitespace-pre-line text-sm"><b>Oldingi izoh:</b> {review.note}</p>
          ) : null}
          {review.status === "pending" ? (
            <DecisionForm planId={plan.id} hash={contentHash(plan)} />
          ) : (
            <p className="mt-2 text-sm text-muted">
              {review.status === "approved" ? "Tasdiqlangan." : "Mijozga qaytarilgan, tuzatilishi kutilmoqda."}
            </p>
          )}
          <Link href="/mutaxassis" className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">
            ← Navbatga qaytish
          </Link>
        </section>
      ) : null}

      {plan.ownerId && !unpaid ? (
        <ImagePanel
          planId={plan.id}
          images={plan.images ?? []}
          max={MAX_IMAGES}
          aiOn={aiImagesOn()}
          aiLeft={Math.max(0, MAX_AI_IMAGES - (plan.aiImagesUsed ?? 0))}
        />
      ) : null}

      <DocPaper plan={plan} blocks={blocks} />

      {/* To'lovdan keyin ham shu joyda qoladi: ochiq turgan oyna yopilib ketmasin. */}
      <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line p-6">
        <div className="max-w-lg">
          <h2 className="text-xl font-bold">{unpaid ? "Hujjatning qolgan qismini oching" : "Hujjat tayyor"}</h2>
          <p className="mt-2 text-sm text-muted">
            {unpaid
              ? "To'lovdan keyin barcha bo'limlar, tahrirlash va Word, PDF, Excel fayllar ochiladi."
              : "Word, PDF yoki Excel ko'rinishida yuklab oling."}
          </p>
        </div>
        {download}
      </section>
      {!unpaid && offers.length ? (
        <section id="tolov" className="mt-8 scroll-mt-6 rounded-lg border border-line p-6">
          <h2 className="text-xl font-bold">Mutaxassis tekshiruvini buyurtma qiling</h2>
          <PlanOffers planId={plan.id} offers={offers} />
        </section>
      ) : null}
    </div>
  );
}

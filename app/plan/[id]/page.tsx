import Link from "next/link";
import { notFound } from "next/navigation";
import CopyLinkButton from "@/components/CopyLinkButton";
import { ReadinessPanel } from "@/components/ReadinessPanel";
import ScriptSwitch from "@/components/ScriptSwitch";
import { buildDocument, coverInfo, splitParagraphs } from "@/lib/document";
import { t } from "@/lib/labels";
import { loadPlan } from "@/lib/store";

export const metadata = {
  title: "Tayyor hujjat — TEO AI",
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

  const blocks = buildDocument(plan);
  const L = t(plan.input.language);
  const locale = plan.input.language === "ru" ? "ru-RU" : "uz-UZ";
  const cover = coverInfo(plan);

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
          <Link className="btn-ghost" href={`/plan/${plan.id}/edit`}>
            Tahrirlash
          </Link>
          <a className="btn-primary" href={`/api/export/docx/${plan.id}`}>
            Word (.docx)
          </a>
          <a className="btn-ghost" href={`/api/export/pdf/${plan.id}`}>
            PDF
          </a>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-lg bg-surface px-4 py-3 text-sm">
        <span className="text-muted">
          Shu havolani saqlab qo&apos;ysangiz, hujjatga keyin ham qaytishingiz
          mumkin:
        </span>
        <CopyLinkButton />
        {plan.input.language === "uz" ? (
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

      <article className="doc-paper mt-10">
        <section className="doc-cover">
          {cover.approve ? (
          <div className="sm:ml-[50%]">
            <p className="mb-1 font-bold">{cover.approve}</p>
            {cover.approverLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <p className="mt-3">______________ {cover.signName}</p>
            <p className="mt-3">{cover.dateLine}</p>
            {cover.stamp ? <p className="mt-1">{cover.stamp}</p> : null}
          </div>
          ) : null}
          <div className="my-auto py-12 text-center">
            <p className="text-[20pt] font-bold">{cover.title}</p>
            <p className="mb-6">{cover.subtitle}</p>
            <p className="text-[16pt] font-bold">{cover.project}</p>
          </div>
          <div>
            {cover.details.map(([label, value]) => (
              <p key={label}>
                <b>{label}:</b> {value}
              </p>
            ))}
          </div>
          <p className="mt-8 text-center">{cover.place}</p>
        </section>

        {blocks.map((block, idx) => {
          if (block.kind === "heading") {
            return (
              <h3
                key={idx}
                className="mt-8 mb-3 font-bold scroll-mt-6"
              >
                {block.text}
              </h3>
            );
          }
          if (block.kind === "contents") {
            return (
              <ol key={idx} className="mb-6 list-none space-y-1">
                {block.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            );
          }
          if (block.kind === "paragraphs") {
            return (
              <div key={idx}>
                {splitParagraphs(block.text).map((p, i) => (
                  <p key={i} className="doc-p">
                    {p}
                  </p>
                ))}
              </div>
            );
          }
          return (
            <div key={idx} className="my-5">
              {block.caption ? (
                <p className="mb-2 font-bold">{block.caption}</p>
              ) : null}
              <div className="overflow-x-auto">
                <table className="doc-table">
                  <thead>
                    <tr>
                      {block.headers.map((h, i) => (
                        <th key={i}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className={
                          block.emphasizeLastRow &&
                          rIdx === block.rows.length - 1
                            ? "emph"
                            : undefined
                        }
                      >
                        {row.map((value, i) => (
                          <td key={i} className="tabular-nums">
                            {value}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </article>
    </div>
  );
}

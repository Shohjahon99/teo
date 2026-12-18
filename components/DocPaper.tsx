import { coverInfo, splitParagraphs, type DocBlock } from "@/lib/document";
import type { StoredPlan } from "@/lib/types";

/** Hujjatning qog'ozdagi ko'rinishi. `images: false` — rasmlarsiz (ochiq ko'rinish). */
export default function DocPaper({
  plan,
  blocks,
  images = true,
}: {
  plan: StoredPlan;
  blocks: DocBlock[];
  images?: boolean;
}) {
  const cover = coverInfo(plan);
  return (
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
          if (block.kind === "image") {
            if (!images) return null;
            return (
              <figure key={idx} className="my-5 text-center">
                {/* Himoyalangan manzil: next/image optimizatori cookie yubormaydi. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/plan/${plan.id}/image/${block.image.id}`}
                  alt={block.caption}
                  width={block.image.width}
                  height={block.image.height}
                  className="mx-auto h-auto max-h-[420px] w-auto max-w-full"
                />
                <figcaption className="mt-2 text-[12pt]">{block.caption}</figcaption>
              </figure>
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
  );
}

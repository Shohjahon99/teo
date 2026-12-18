import { LEGAL_DATE, legalDetails } from "@/lib/legal";

export type LegalSection = [title: string, paragraphs: string[]];

export default function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <article className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted">Kuchga kirgan sana: {LEGAL_DATE}</p>
      <p className="mt-6 leading-relaxed">{intro}</p>
      {sections.map(([heading, paragraphs], i) => (
        <section key={heading} className="mt-8">
          <h2 className="text-lg font-bold">
            {i + 1}. {heading}
          </h2>
          {paragraphs.map((text, j) => (
            <p key={j} className="mt-2.5 leading-relaxed">
              {i + 1}.{j + 1}. {text}
            </p>
          ))}
        </section>
      ))}
      <section className="mt-8">
        <h2 className="text-lg font-bold">{sections.length + 1}. Rekvizitlar</h2>
        <dl className="mt-3 divide-y divide-line border-y border-line text-sm">
          {legalDetails().map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-2.5">
              <dt className="text-muted">{label}</dt>
              <dd className="text-right font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </article>
  );
}

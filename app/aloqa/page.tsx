import FaqList from "@/components/FaqList";
import { CONTACT_PHONE } from "@/lib/site";

export const metadata = {
  title: "Biznes-reja bo'yicha savol-javoblar va aloqa | TEO AI",
  description: "Biznes-reja tayyorlash bo'yicha ko'p beriladigan savollar va aloqa telefoni.",
  alternates: { canonical: "/aloqa" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Savollar va aloqa</h1>
      <p className="mt-3 text-muted">
        Javob topolmasangiz, qo&apos;ng&apos;iroq qiling:{" "}
        <a
          className="font-semibold text-brand hover:underline"
          href={`tel:${CONTACT_PHONE.replace(/\s/g, "")}`}
        >
          {CONTACT_PHONE}
        </a>
      </p>
      <div className="mt-8">
        <FaqList />
      </div>
    </div>
  );
}

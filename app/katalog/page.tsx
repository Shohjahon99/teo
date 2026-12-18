import Link from "next/link";
import { CATEGORIES, TEMPLATES } from "@/lib/templates";

export const metadata = {
  title: "Biznes-reja namunalari: sohalar bo'yicha | TEO AI",
  description:
    "Non sexi, issiqxona, sut fermasi, go'zallik saloni va boshqa sohalar uchun biznes-reja namunalari. Raqamlarni o'zingiznikiga almashtiring va hujjatni tayyorlang.",
  alternates: { canonical: "/katalog" },
};

export default function CatalogPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Biznes-reja namunalari</h1>
      <p className="mt-3 max-w-2xl text-muted leading-relaxed">
        Sohangizga yaqin namunani tanlang. Forma taxminiy raqamlar bilan
        to&apos;ldiriladi, siz ularni o&apos;zingiznikiga almashtirasiz.
      </p>
      {CATEGORIES.map((category) => (
        <section key={category} className="mt-10">
          <h2 className="text-lg font-bold">{category}</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TEMPLATES.filter((item) => item.category === category).map((item) => (
              <li key={item.slug}>
                <Link
                  href={`/katalog/${item.slug}`}
                  className="block h-full rounded-lg border border-line p-5 transition-colors hover:border-brand"
                >
                  <span className="font-semibold">{item.title}</span>
                  <span className="mt-1.5 block text-sm leading-relaxed text-muted">
                    {item.summary}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-10 text-sm text-muted">
        Sohangiz yo&apos;qmi?{" "}
        <Link href="/new" className="font-semibold text-brand hover:underline">
          Bo&apos;sh formadan boshlang
        </Link>
        : istalgan faoliyat turi uchun ishlaydi.
      </p>
    </div>
  );
}

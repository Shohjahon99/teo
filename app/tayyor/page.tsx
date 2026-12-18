import type { Metadata } from "next";
import Link from "next/link";
import ReadyList from "@/components/ReadyList";
import { publicReady } from "@/lib/ready";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Tayyor biznes-rejalar: Word va PDF yuklab olish | TEO AI",
    description:
      "Tayyor biznes-rejalarni Word yoki PDF ko'rinishida yuklab oling va o'z ma'lumotlaringiz bilan to'ldiring.",
    alternates: { canonical: "/tayyor" },
    // Bo'sh sahifa qidiruvga chiqmasin.
    robots: (await publicReady()).length ? undefined : { index: false },
  };
}
export const instant = false;

export default async function ReadyPage() {
  const items = await publicReady();
  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Tayyor biznes-rejalar</h1>
      <p className="mb-8 mt-3 max-w-2xl leading-relaxed text-muted">
        Word yoki PDF ko&apos;rinishida yuklab oling va o&apos;z ma&apos;lumotlaringiz bilan to&apos;ldiring.
        Aynan sizning raqamlaringiz bilan kerak bo&apos;lsa,{" "}
        <Link href="/new" className="font-semibold text-brand hover:underline">yangi hujjat tayyorlang</Link>.
      </p>
      {items.length ? <ReadyList items={items} /> : <p className="text-muted">Hozircha tayyor reja yo&apos;q.</p>}
    </div>
  );
}

import Link from "next/link";
import { connection } from "next/server";
import ReadyList from "@/components/ReadyList";
import { publicReady } from "@/lib/ready";

const SHOWN = 6;

/** Bosh sahifadagi bo'lim; admin hech narsa chiqarmagan bo'lsa, ko'rinmaydi. */
export default async function HomeReady() {
  await connection();
  const items = await publicReady();
  if (!items.length) return null;
  return (
    <section id="tayyor" className="scroll-mt-6 border-t border-line py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-xl font-bold">Tayyor biznes-rejalar</h2>
        {items.length > SHOWN ? (
          <Link href="/tayyor" className="text-sm font-semibold text-brand hover:underline">
            Barchasi ({items.length})
          </Link>
        ) : null}
      </div>
      <p className="mb-5 mt-2 text-sm text-muted">
        Word yoki PDF ko&apos;rinishida yuklab oling va o&apos;z ma&apos;lumotlaringiz bilan to&apos;ldiring.
      </p>
      <ReadyList items={items.slice(0, SHOWN)} />
    </section>
  );
}

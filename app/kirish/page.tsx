import { redirect } from "next/navigation";
import AuthRedirect from "@/components/AuthRedirect";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Kirish — TEO AI", robots: { index: false } };
export const instant = false;

/** Faqat saytning o'z ichidagi manzilga qaytariladi. */
function safeNext(value: unknown): string {
  return typeof value === "string" && /^\/(?!\/)[\w\-/?=&]*$/.test(value) ? value : "/kabinet";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <h1 className="mb-8 text-center text-2xl font-bold">Hisobingizga kiring</h1>
      <AuthRedirect next={next} />
    </div>
  );
}

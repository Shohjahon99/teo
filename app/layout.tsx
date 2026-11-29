import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext", "cyrillic"],
});

export const metadata: Metadata = {
  title: "TEO Generator — Biznes-reja va texnik-iqtisodiy asoslash",
  description:
    "O'zbekiston banklari talablariga mos biznes-reja va TEO hujjatlarini AI yordamida tayyorlash platformasi",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        <header className="border-b border-line">
          <div className="mx-auto max-w-5xl px-5 h-14 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-brand text-white text-sm font-bold">
                T
              </span>
              <span>TEO Generator</span>
            </Link>
            <Link
              href="/new"
              className="text-sm font-semibold text-brand hover:underline"
            >
              Yangi hujjat
            </Link>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line mt-16">
          <div className="mx-auto max-w-5xl px-5 py-6 text-xs text-muted">
            Hujjatlar AI yordamida tayyorlanadi. Bankka topshirishdan oldin
            ma&apos;lumotlarni albatta tekshirib chiqing.
          </div>
        </footer>
      </body>
    </html>
  );
}

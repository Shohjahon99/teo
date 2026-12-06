import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import FeedbackForm from "@/components/FeedbackForm";
import Logo from "@/components/Logo";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext", "cyrillic"],
});

export const metadata: Metadata = {
  title: "TEO AI — biznes-reja va TEO 5 daqiqada",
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
              <Logo />
              <span className="hidden sm:inline text-xs font-normal text-muted">
                · biznes-reja va TEO 5 daqiqada
              </span>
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
          <div className="mx-auto max-w-5xl px-5 py-6 space-y-5">
            <FeedbackForm />
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-muted">
              <p>
                Hujjatlar AI yordamida tayyorlanadi. Bankka topshirishdan oldin
                ma&apos;lumotlarni albatta tekshirib chiqing.
              </p>
              <a
                href="tel:+998994252599"
                className="shrink-0 font-semibold text-ink hover:text-brand"
              >
                📞 +998 99 425 25 99
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}

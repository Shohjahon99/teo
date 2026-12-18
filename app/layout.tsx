import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import AccountLink from "@/components/AccountLink";
import FeedbackForm from "@/components/FeedbackForm";
import Logo from "@/components/Logo";
import { CONTACT_PHONE, SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext", "cyrillic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Biznes-reja tuzish onlayn: bank krediti uchun TEO | TEO AI",
  description:
    "Bank krediti uchun biznes-reja va TEO (texnik-iqtisodiy asoslash) hujjatini onlayn tayyorlang. NPV, IRR, DSCR hisob-kitobi, Word, PDF va Excel fayllar.",
  applicationName: "TEO AI",
  openGraph: { type: "website", siteName: "TEO AI", locale: "uz_UZ" },
  twitter: { card: "summary_large_image" },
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
              <span className="hidden lg:inline text-xs font-normal text-muted">
                · biznes-reja va TEO 5 daqiqada
              </span>
            </Link>
            <nav className="flex items-center gap-4 text-sm sm:gap-6">
              <Link href="/katalog" className="hidden hover:text-brand sm:inline">Namunalar</Link>
              <Link href="/narxlar" className="hidden hover:text-brand sm:inline">Narxlar</Link>
              <Link href="/aloqa" className="hidden hover:text-brand sm:inline">Savollar</Link>
              <Suspense fallback={<span className="text-muted">Kirish</span>}>
                <AccountLink />
              </Suspense>
              <Link href="/new" className="font-semibold text-brand hover:underline">
                Yangi hujjat
              </Link>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line mt-16">
          <div className="mx-auto max-w-5xl px-5 py-6 space-y-5">
            <FeedbackForm />
            <nav className="flex flex-wrap gap-4 text-sm">
              <Link href="/katalog" className="hover:text-brand">Namunalar</Link>
              <Link href="/qollanma" className="hover:text-brand">Biznes-reja qanday tuziladi</Link>
              <Link href="/narxlar" className="hover:text-brand">Narxlar</Link>
              <Link href="/aloqa" className="hover:text-brand">Savollar va aloqa</Link>
              <Link href="/oferta" className="hover:text-brand">Oferta</Link>
              <Link href="/maxfiylik" className="hover:text-brand">Maxfiylik</Link>
            </nav>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-muted">
              <p>
                Hujjatlar AI yordamida tayyorlanadi. Bankka topshirishdan oldin
                ma&apos;lumotlarni albatta tekshirib chiqing.
              </p>
              <a
                href={`tel:${CONTACT_PHONE.replace(/\s/g, "")}`}
                className="shrink-0 font-semibold text-ink hover:text-brand"
              >
                📞 {CONTACT_PHONE}
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}

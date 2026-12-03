import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { isLocale, LOCALES, uiStrings } from "@/lib/i18n";
import { THEME_SCRIPT } from "@/lib/theme";
import "../../globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: locale === "pt" ? "proposta-pdf: proposta comercial em PDF" : "proposta-pdf: commercial proposal as PDF",
    description: uiStrings(locale).tagline,
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const ui = uiStrings(locale);
  return (
    <html lang={locale === "pt" ? "pt-BR" : "en"} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a className="skip" href="#conteudo">
          {ui.skip}
        </a>
        <header className="top">
          <div className="wrap">
            <Link className="brand" href={`/${locale}`}>
              {ui.appName}
            </Link>
            <nav className="langs" aria-label={ui.langLabel}>
              {LOCALES.map((l) => (
                <Link key={l} href={`/${l}`} hrefLang={l} lang={l} aria-current={l === locale ? "page" : undefined}>
                  {l.toUpperCase()}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main id="conteudo" className="wrap">
          {children}
        </main>
        <footer className="foot">
          <div className="wrap">
            <span>
              {locale === "pt" ? "feito por " : "made by "}
              <a href="https://edsondev.com.br">edsondev.com.br</a>
            </span>
            <span>{ui.privacy}</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

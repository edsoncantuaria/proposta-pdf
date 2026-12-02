import { notFound } from "next/navigation";
import { ProposalForm } from "@/components/ProposalForm";
import { isLocale, uiStrings } from "@/lib/i18n";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const ui = uiStrings(locale);
  return (
    <>
      <section className="intro">
        <h1>{locale === "pt" ? "Proposta comercial em PDF" : "Commercial proposal as a PDF"}</h1>
        <p>{ui.tagline}</p>
      </section>
      <ProposalForm locale={locale} ui={ui} />
    </>
  );
}

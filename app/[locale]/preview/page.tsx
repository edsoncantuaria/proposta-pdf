import { notFound } from "next/navigation";
import { PreviewClient } from "@/components/PreviewClient";
import { isLocale, uiStrings } from "@/lib/i18n";

export default async function Preview({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ id?: string; exemplo?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { id, exemplo } = await searchParams;
  return <PreviewClient locale={locale} ui={uiStrings(locale)} id={id ?? null} example={exemplo !== undefined} />;
}

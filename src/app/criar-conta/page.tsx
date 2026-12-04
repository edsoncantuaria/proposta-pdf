import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { getSession } from "@/lib/http";
import { getLocale } from "@/lib/locale";
import { tr } from "@/lib/i18n";

export async function generateMetadata() {
  return { title: tr(await getLocale()).createAccount };
}

export default async function Page() {
  if (await getSession()) redirect("/hoje");
  const locale = await getLocale();
  return (
    <AuthShell locale={locale}>
      <AuthForm mode="signup" locale={locale} />
    </AuthShell>
  );
}

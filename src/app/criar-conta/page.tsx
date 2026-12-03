import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { Mark } from "@/components/Logo";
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
    <main id="main" className="center">
      <div className="narrow">
        <Link href="/" className="brand" style={{ margin: 0 }}><Mark />{tr(locale).appName.toLowerCase()}</Link>
        <AuthForm mode="signup" locale={locale} />
      </div>
    </main>
  );
}

import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { Mark } from "@/components/Logo";
import { getLocale } from "@/lib/locale";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Nova senha" };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const locale = await getLocale();
  return (
    <main id="main" className="center">
      <div className="narrow">
        <Link href="/" className="brand" style={{ margin: 0 }}><Mark />{tr(locale).appName.toLowerCase()}</Link>
        <AuthForm mode="reset" locale={locale} token={token} />
      </div>
    </main>
  );
}

import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { getLocale } from "@/lib/locale";

export const metadata = { title: "Nova senha" };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const locale = await getLocale();
  return (
    <AuthShell locale={locale}>
      <AuthForm mode="reset" locale={locale} token={token} />
    </AuthShell>
  );
}

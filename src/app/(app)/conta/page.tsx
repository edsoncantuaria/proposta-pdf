import { AccountForms } from "@/components/AccountForms";
import { requireSession } from "@/lib/http";
import { getTheme } from "@/lib/locale";
import { tr } from "@/lib/i18n";

export async function generateMetadata() {
  return { title: tr((await requireSession()).locale).accountTitle };
}
export default async function Account() {
  const s = await requireSession();
  return <AccountForms locale={s.locale} name={s.workspaceName} issuerEmail={s.issuerEmail} email={s.email} theme={await getTheme()} />;
}

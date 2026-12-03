import { AccountForms } from "@/components/AccountForms";
import { requireSession } from "@/lib/http";
import { getTheme } from "@/lib/locale";
import { tr } from "@/lib/i18n";
import { getDb } from "@/lib/db";
import { getProfile } from "@/lib/service/library";
import { smtpConfigured } from "@/lib/mail";
import { totpStatus } from "@/lib/service/totp";

export async function generateMetadata() {
  return { title: tr((await requireSession()).locale).accountTitle };
}
export default async function Account() {
  const s = await requireSession();
  return <AccountForms locale={s.locale} name={s.workspaceName} issuerEmail={s.issuerEmail} email={s.email} theme={await getTheme()} profile={getProfile(getDb(), s.workspaceId)} totp={totpStatus(getDb(), s.userId)} mailOk={smtpConfigured() || process.env.BRIO_MAIL_LOG === "1"} />;
}

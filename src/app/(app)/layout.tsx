import { AppNav } from "@/components/AppNav";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/http";
import { getLogo } from "@/lib/service/library";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSession();
  return (
    <div className="shell">
      <AppNav locale={s.locale} workspace={s.workspaceName} logo={getLogo(getDb(), s.workspaceId)} />
      <main id="main" className="main">{children}</main>
    </div>
  );
}

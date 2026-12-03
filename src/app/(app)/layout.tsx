import { AppNav } from "@/components/AppNav";
import { requireSession } from "@/lib/http";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSession();
  return (
    <div className="shell">
      <AppNav locale={s.locale} workspace={s.workspaceName} />
      <main id="main" className="main">{children}</main>
    </div>
  );
}

import { ClientsManager } from "@/components/ClientsManager";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/http";
import { tr } from "@/lib/i18n";
import { pageParam } from "@/components/Pager";
import { listClientsPage } from "@/lib/service/library";

export async function generateMetadata() {
  return { title: tr((await requireSession()).locale).clientsTitle };
}
export default async function Clients({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const s = await requireSession();
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80);
  const page = pageParam(sp.page);
  const r = listClientsPage(getDb(), s.workspaceId, { q, page });
  return <ClientsManager clients={r.items} total={r.total} page={page} q={q} locale={s.locale} />;
}

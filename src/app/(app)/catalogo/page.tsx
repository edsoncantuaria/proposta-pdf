import { CatalogManager } from "@/components/CatalogManager";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/http";
import { tr } from "@/lib/i18n";
import { pageParam } from "@/components/Pager";
import { listCatalogPage } from "@/lib/service/library";

export async function generateMetadata() {
  return { title: tr((await requireSession()).locale).catalogTitle };
}
export default async function Catalog({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const s = await requireSession();
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80);
  const page = pageParam(sp.page);
  const r = listCatalogPage(getDb(), s.workspaceId, { q, page });
  return <CatalogManager items={r.items} total={r.total} page={page} q={q} locale={s.locale} />;
}

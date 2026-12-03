import { CatalogManager } from "@/components/CatalogManager";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/http";
import { tr } from "@/lib/i18n";
import { listCatalog } from "@/lib/service/library";

export async function generateMetadata() {
  return { title: tr((await requireSession()).locale).catalogTitle };
}
export default async function Catalog() {
  const s = await requireSession();
  return <CatalogManager items={listCatalog(getDb(), s.workspaceId)} locale={s.locale} />;
}

import { TemplatesList } from "@/components/TemplatesList";
import { pageParam } from "@/components/Pager";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/http";
import { tr } from "@/lib/i18n";
import { totalOf } from "@/lib/service/proposals";
import { listTemplatesPage } from "@/lib/service/library";

export async function generateMetadata() {
  return { title: tr((await requireSession()).locale).templatesTitle };
}
export default async function Templates({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const s = await requireSession();
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80);
  const page = pageParam(sp.page);
  const r = listTemplatesPage(getDb(), s.workspaceId, { q, page });
  const rows = r.items.map((x) => ({ id: x.id, name: x.name, items: x.data.items.length, totalCents: totalOf(x.data), currency: x.data.currency ?? "BRL" }));
  return <TemplatesList templates={rows} total={r.total} page={page} q={q} locale={s.locale} />;
}

import { TemplatesList } from "@/components/TemplatesList";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/http";
import { tr } from "@/lib/i18n";
import { totalOf } from "@/lib/service/proposals";
import { listTemplates } from "@/lib/service/library";

export async function generateMetadata() {
  return { title: tr((await requireSession()).locale).templatesTitle };
}
export default async function Templates() {
  const s = await requireSession();
  const t = tr(s.locale);
  const rows = listTemplates(getDb(), s.workspaceId).map((x) => ({ id: x.id, name: x.name, items: x.data.items.length, totalCents: totalOf(x.data) }));
  return (
    <div className="stack" style={{ gap: 20 }}>
      <h1>{t.templatesTitle}</h1>
      <TemplatesList templates={rows} locale={s.locale} />
    </div>
  );
}

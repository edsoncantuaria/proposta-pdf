"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookMarked } from "lucide-react";
import { api } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import { tr } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

export function TemplatesList({ templates, locale }: { templates: { id: string; name: string; items: number; totalCents: number }[]; locale: Locale }) {
  const t = tr(locale);
  const router = useRouter();
  async function remove(id: string) {
    if (!confirm(t.confirmDelete)) return;
    await api(`/api/templates/${id}`, "DELETE");
    router.refresh();
  }
  if (templates.length === 0) return <div className="empty"><span className="ibox"><BookMarked aria-hidden="true" /></span><h2>{t.noTemplates}</h2><p className="muted" style={{ maxWidth: 420 }}>{t.noTemplatesBody}</p></div>;
  return (
    <div className="list">
      {templates.map((x) => (
        <div key={x.id} className="item">
          <span><span className="t">{x.name}</span><span className="s" style={{ display: "block" }}>{x.items} · {formatMoney(x.totalCents, locale)}</span></span>
          <span className="row"><Link className="btn btn-sm btn-primary" href={`/propostas/nova?modelo=${x.id}`}>{t.useTemplate}</Link><button className="btn btn-sm btn-danger" onClick={() => remove(x.id)}>{t.delete}</button></span>
        </div>
      ))}
    </div>
  );
}

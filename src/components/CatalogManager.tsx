"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Package, Plus } from "lucide-react";
import { CsvImport } from "./CsvImport";
import { MoneyInput } from "./Inputs";
import { api, ApiError } from "@/lib/client";
import { errMessage, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import type { Locale } from "@/lib/types";

type Row = { id: string; name: string; description: string; unit: string; priceCents: number };

function ItemForm({ row, locale, onDone }: { row?: Row; locale: Locale; onDone: () => void }) {
  const t = tr(locale);
  const router = useRouter();
  const [cents, setCents] = useState(row?.priceCents ?? 0);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const id = row?.id ?? "new";
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr("");
    try { await api(row ? `/api/catalog/${row.id}` : "/api/catalog", row ? "PUT" : "POST", { name: f.get("name"), description: f.get("description"), unit: f.get("unit"), priceCents: cents }); router.refresh(); onDone(); }
    catch (x) { setErr(errMessage(locale, x instanceof ApiError ? x.code : "internal")); setBusy(false); }
  }
  async function remove() {
    if (!row || !confirm(t.confirmDelete)) return;
    await api(`/api/catalog/${row.id}`, "DELETE"); router.refresh(); onDone();
  }
  return (
    <form className="card stack" onSubmit={submit}>
      <div className="grid2">
        <div className="f"><label htmlFor={`n-${id}`}>{t.name}</label><input id={`n-${id}`} name="name" className="in" defaultValue={row?.name} required maxLength={200} /></div>
        <div className="f"><label htmlFor={`u-${id}`}>{t.unit}</label><input id={`u-${id}`} name="unit" className="in" defaultValue={row?.unit} maxLength={20} /></div>
        <div className="f"><label htmlFor={`p-${id}`}>{t.price}</label><MoneyInput id={`p-${id}`} cents={cents} onChange={setCents} locale={locale} /></div>
      </div>
      <div className="f"><label htmlFor={`d-${id}`}>{t.description}</label><textarea id={`d-${id}`} name="description" className="in" defaultValue={row?.description} maxLength={1000} /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row">
        <button className="btn btn-primary" disabled={busy}>{t.save}</button>
        <button type="button" className="btn btn-ghost" onClick={onDone}>{t.cancel}</button>
        {row && <button type="button" className="btn btn-danger" style={{ marginLeft: "auto" }} onClick={remove}>{t.delete}</button>}
      </div>
    </form>
  );
}

export function CatalogManager({ items, locale }: { items: Row[]; locale: Locale }) {
  const t = tr(locale);
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-head">
        <h1>{t.catalogTitle}</h1>
        <button className="btn btn-primary" onClick={() => setEditing("new")}><Plus aria-hidden="true" />{t.newItem}</button>
      </div>
      {editing === "new" && <ItemForm locale={locale} onDone={() => setEditing(null)} />}
      {items.length === 0 && editing !== "new" ? (
        <div className="empty"><span className="ibox"><Package aria-hidden="true" /></span><h2>{t.noCatalog}</h2><p className="muted" style={{ maxWidth: 420 }}>{t.noCatalogBody}</p></div>
      ) : (
        <div className="list">
          {items.map((r) => editing === r.id ? <ItemForm key={r.id} row={r} locale={locale} onDone={() => setEditing(null)} /> : (
            <button key={r.id} className="item" style={{ textAlign: "left", cursor: "pointer", font: "inherit" }} onClick={() => setEditing(r.id)}>
              <span><span className="t">{r.name}</span>{r.description && <span className="s" style={{ display: "block" }}>{r.description}</span>}</span>
              <span className="r"><b className="num">{formatMoney(r.priceCents, locale)}</b>{r.unit && <span className="s">/ {r.unit}</span>}</span>
            </button>
          ))}
        </div>
      )}
      <CsvImport kind="catalog" locale={locale} help={t.csvHelpCatalog} />
    </div>
  );
}

"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Package, Plus, Search } from "lucide-react";
import { ConfirmDialog } from "./ConfirmDialog";
import { Pager } from "./Pager";
import { CsvImport } from "./CsvImport";
import { MoneyInput } from "./Inputs";
import { api, ApiError } from "@/lib/client";
import { errMessage, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { tu } from "@/lib/i18n-ui";
import { defaultCurrency, type Locale } from "@/lib/types";

type Row = { id: string; name: string; description: string; unit: string; priceCents: number };

function ItemForm({ row, locale, onDone }: { row?: Row; locale: Locale; onDone: () => void }) {
  const t = tr(locale);
  const router = useRouter();
  const [cents, setCents] = useState(row?.priceCents ?? 0);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [askDel, setAskDel] = useState(false);
  const id = row?.id ?? "new";
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr("");
    try { await api(row ? `/api/catalog/${row.id}` : "/api/catalog", row ? "PUT" : "POST", { name: f.get("name"), description: f.get("description"), unit: f.get("unit"), priceCents: cents }); router.refresh(); onDone(); }
    catch (x) { setErr(errMessage(locale, x instanceof ApiError ? x.code : "internal")); setBusy(false); }
  }
  async function remove() {
    if (!row) return;
    setBusy(true);
    try { await api(`/api/catalog/${row.id}`, "DELETE"); router.refresh(); onDone(); }
    finally { setBusy(false); setAskDel(false); }
  }
  return (
    <form className="card stack" onSubmit={submit}>
      <div className="grid3">
        <div className="f"><label htmlFor={`n-${id}`}>{t.name}</label><input id={`n-${id}`} name="name" className="in" defaultValue={row?.name} required maxLength={200} /></div>
        <div className="f"><label htmlFor={`u-${id}`}>{t.unit}</label><input id={`u-${id}`} name="unit" className="in" defaultValue={row?.unit} maxLength={20} /></div>
        <div className="f"><label htmlFor={`p-${id}`}>{t.price}</label><MoneyInput id={`p-${id}`} cents={cents} onChange={setCents} locale={locale} /></div>
      </div>
      <div className="f"><label htmlFor={`d-${id}`}>{t.description}</label><textarea id={`d-${id}`} name="description" className="in" defaultValue={row?.description} maxLength={1000} /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row">
        <button className="btn btn-primary" disabled={busy}>{t.save}</button>
        <button type="button" className="btn btn-ghost" onClick={onDone}>{t.cancel}</button>
        {row && <button type="button" className="btn btn-danger" style={{ marginLeft: "auto" }} onClick={() => setAskDel(true)}>{t.delete}</button>}
      </div>
      <ConfirmDialog open={askDel} title={tu(locale).confirmTitle} message={t.confirmDelete} confirmLabel={t.delete} cancelLabel={t.cancel} danger busy={busy} onConfirm={remove} onCancel={() => setAskDel(false)} />
    </form>
  );
}

export function CatalogManager({ items, total, page, q, locale }: { items: Row[]; total: number; page: number; q: string; locale: Locale }) {
  const t = tr(locale);
  const u = tu(locale);
  const [editing, setEditing] = useState<string | null>(null);
  const current = items.find((r) => r.id === editing);
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <h1>{t.catalogTitle}</h1>
        <button className="btn btn-primary" onClick={() => setEditing("new")}><Plus aria-hidden="true" />{t.newItem}</button>
      </div>
      {editing === "new" && <ItemForm locale={locale} onDone={() => setEditing(null)} />}
      {current && <ItemForm key={current.id} row={current} locale={locale} onDone={() => setEditing(null)} />}
      {total === 0 && !q && editing !== "new" ? (
        <div className="empty"><span className="ibox"><Package aria-hidden="true" /></span><h2>{t.noCatalog}</h2><p className="muted" style={{ maxWidth: 420 }}>{t.noCatalogBody}</p></div>
      ) : (
        <>
          <form className="toolbar" action="/catalogo" role="search">
            <div className="f grow"><label className="sr" htmlFor="kq">{u.search}</label><input id="kq" name="q" type="search" className="in" placeholder={u.search} defaultValue={q} maxLength={80} /></div>
            <button className="btn"><Search aria-hidden="true" />{u.search}</button>
            {q && <Link className="btn btn-ghost" href="/catalogo">{u.clear}</Link>}
          </form>
          {items.length === 0 ? <p className="muted">{u.noMatch}</p> : (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th scope="col">{u.colItem}</th><th scope="col">{u.colDescription}</th><th scope="col">{u.colUnit}</th><th scope="col" className="n">{u.colPrice}</th><th scope="col"><span className="sr">{t.edit}</span></th></tr></thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id} className="click-row" onClick={() => { setEditing(r.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                      <td><b>{r.name}</b></td><td className="muted">{r.description || "—"}</td><td>{r.unit || "—"}</td><td className="n"><b>{formatMoney(r.priceCents, locale, defaultCurrency(locale))}</b></td>
                      <td className="n" onClick={(e) => e.stopPropagation()}><button className="btn btn-sm" onClick={() => { setEditing(r.id); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label={`${t.edit} ${r.name}`}>{t.edit}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager base="/catalogo" params={{ q }} page={page} total={total} labels={{ prev: u.prev, next: u.next, of: u.of }} />
        </>
      )}
      <CsvImport kind="catalog" locale={locale} help={t.csvHelpCatalog} />
    </div>
  );
}

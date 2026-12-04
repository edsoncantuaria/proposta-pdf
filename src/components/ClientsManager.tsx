"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Search, Users } from "lucide-react";
import { ConfirmDialog } from "./ConfirmDialog";
import { Pager } from "./Pager";
import { CsvImport } from "./CsvImport";
import { api, ApiError } from "@/lib/client";
import { digits, formatTaxId } from "@/lib/br";
import { errMessage, tr } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";
import { tu } from "@/lib/i18n-ui";
import type { Locale } from "@/lib/types";

type C = { id: string; name: string; company: string; email: string; phone: string; document: string; notes: string; proposals: number };

function ClientForm({ c, locale, onDone }: { c?: C; locale: Locale; onDone: () => void }) {
  const t = tr(locale);
  const router = useRouter();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [askDel, setAskDel] = useState(false);
  const [doc, setDoc] = useState(c?.document ?? "");
  const [lookup, setLookup] = useState<{ busy: boolean; msg: string }>({ busy: false, msg: "" });
  async function findCnpj() {
    setLookup({ busy: true, msg: "" });
    try {
      const co = await api<{ razaoSocial: string; nomeFantasia: string; situacao: string; municipio: string; uf: string }>(`/api/cnpj/${digits(doc)}`);
      const fill = (field: string, text: string) => { const el = document.getElementById(`${field}-${c?.id ?? "new"}`) as HTMLInputElement | null; if (el && text && !el.value.trim()) el.value = text; };
      fill("c", co.razaoSocial);
      fill("n", co.nomeFantasia || co.razaoSocial);
      setDoc(formatTaxId(doc));
      setLookup({ busy: false, msg: `${co.razaoSocial} — ${co.situacao.toLowerCase()}${co.municipio ? ` — ${co.municipio}/${co.uf}` : ""}` });
    } catch (x) {
      setLookup({ busy: false, msg: x instanceof ApiError && x.status === 404 ? tx(locale).cnpjNotFound : errMessage(locale, x instanceof ApiError ? x.code : "internal") });
    }
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = { name: f.get("name"), company: f.get("company"), email: f.get("email"), phone: f.get("phone"), document: f.get("document"), notes: f.get("notes") };
    setBusy(true); setErr("");
    try { await api(c ? `/api/clients/${c.id}` : "/api/clients", c ? "PUT" : "POST", body); router.refresh(); onDone(); }
    catch (x) { setErr(errMessage(locale, x instanceof ApiError ? x.code : "internal")); setBusy(false); }
  }
  async function remove() {
    if (!c) return;
    setBusy(true);
    try { await api(`/api/clients/${c.id}`, "DELETE"); router.refresh(); onDone(); }
    finally { setBusy(false); setAskDel(false); }
  }
  const id = c?.id ?? "new";
  return (
    <form className="card stack" onSubmit={submit}>
      <div className="grid3">
        <div className="f"><label htmlFor={`n-${id}`}>{t.name}</label><input id={`n-${id}`} name="name" className="in" defaultValue={c?.name} required maxLength={160} /></div>
        <div className="f"><label htmlFor={`c-${id}`}>{t.company}</label><input id={`c-${id}`} name="company" className="in" defaultValue={c?.company} maxLength={160} /></div>
        <div className="f"><label htmlFor={`e-${id}`}>{t.email}</label><input id={`e-${id}`} name="email" type="email" className="in" defaultValue={c?.email} /></div>
        <div className="f"><label htmlFor={`p-${id}`}>{t.phone}</label><input id={`p-${id}`} name="phone" className="in" defaultValue={c?.phone} inputMode="tel" /></div>
        <div className="f">
          <label htmlFor={`d-${id}`}>{tx(locale).clientDocument}</label>
          <div className="row">
            <input id={`d-${id}`} name="document" className="in num grow" value={doc} onChange={(e) => { setDoc(e.target.value); setLookup({ busy: false, msg: "" }); }} inputMode="numeric" maxLength={20} aria-describedby={`ds-${id}`} />
            {digits(doc).length === 14 && <button type="button" className="btn btn-sm" onClick={findCnpj} disabled={lookup.busy}>{lookup.busy ? tx(locale).lookingUp : tx(locale).lookupCnpj}</button>}
          </div>
          <span id={`ds-${id}`} className="hint" role="status" aria-live="polite">{lookup.msg}</span>
        </div>
      </div>
      <div className="f"><label htmlFor={`o-${id}`}>{t.notes}</label><textarea id={`o-${id}`} name="notes" className="in" defaultValue={c?.notes} /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row">
        <button className="btn btn-primary" disabled={busy}>{t.save}</button>
        <button type="button" className="btn btn-ghost" onClick={onDone}>{t.cancel}</button>
        {c && <button type="button" className="btn btn-danger" style={{ marginLeft: "auto" }} onClick={() => setAskDel(true)}>{t.delete}</button>}
      </div>
      <ConfirmDialog open={askDel} title={tu(locale).confirmTitle} message={t.confirmDelete} confirmLabel={t.delete} cancelLabel={t.cancel} danger busy={busy} onConfirm={remove} onCancel={() => setAskDel(false)} />
    </form>
  );
}

export function ClientsManager({ clients, total, page, q, locale }: { clients: C[]; total: number; page: number; q: string; locale: Locale }) {
  const t = tr(locale);
  const u = tu(locale);
  const [editing, setEditing] = useState<string | null>(null);
  const current = clients.find((c) => c.id === editing);
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <h1>{t.clientsTitle}</h1>
        <button className="btn btn-primary" onClick={() => setEditing("new")}><Plus aria-hidden="true" />{t.newClient}</button>
      </div>
      {editing === "new" && <ClientForm locale={locale} onDone={() => setEditing(null)} />}
      {current && <ClientForm key={current.id} c={current} locale={locale} onDone={() => setEditing(null)} />}
      {total === 0 && !q && editing !== "new" ? (
        <div className="empty"><span className="ibox"><Users aria-hidden="true" /></span><h2>{t.noClients}</h2><p className="muted" style={{ maxWidth: 420 }}>{t.noClientsBody}</p></div>
      ) : (
        <>
          <form className="toolbar" action="/clientes" role="search">
            <div className="f grow"><label className="sr" htmlFor="cq">{u.search}</label><input id="cq" name="q" type="search" className="in" placeholder={u.search} defaultValue={q} maxLength={80} /></div>
            <button className="btn"><Search aria-hidden="true" />{u.search}</button>
            {q && <Link className="btn btn-ghost" href="/clientes">{u.clear}</Link>}
          </form>
          {clients.length === 0 ? <p className="muted">{u.noMatch}</p> : (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th scope="col">{u.colName}</th><th scope="col">{u.colCompany}</th><th scope="col">{u.colEmail}</th><th scope="col" className="n">{u.colProposals}</th><th scope="col"><span className="sr">{t.save}</span></th></tr></thead>
                <tbody>
                  {clients.map((c) => (
                    <tr key={c.id} className="click-row" onClick={() => { setEditing(c.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                      <td><b>{c.name}</b></td><td>{c.company || "—"}</td><td>{c.email || "—"}</td><td className="n">{c.proposals}</td>
                      <td className="n" onClick={(e) => e.stopPropagation()}><button className="btn btn-sm" onClick={() => { setEditing(c.id); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label={`${t.edit} ${c.name}`}>{t.edit}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager base="/clientes" params={{ q }} page={page} total={total} labels={{ prev: u.prev, next: u.next, of: u.of }} />
        </>
      )}
      <CsvImport kind="clients" locale={locale} help={t.csvHelpClients} />
    </div>
  );
}

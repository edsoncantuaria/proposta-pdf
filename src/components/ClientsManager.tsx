"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Users } from "lucide-react";
import { CsvImport } from "./CsvImport";
import { api, ApiError } from "@/lib/client";
import { errMessage, tr } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";
import type { Locale } from "@/lib/types";

type C = { id: string; name: string; company: string; email: string; phone: string; document: string; notes: string; proposals: number };

function ClientForm({ c, locale, onDone }: { c?: C; locale: Locale; onDone: () => void }) {
  const t = tr(locale);
  const router = useRouter();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = { name: f.get("name"), company: f.get("company"), email: f.get("email"), phone: f.get("phone"), document: f.get("document"), notes: f.get("notes") };
    setBusy(true); setErr("");
    try { await api(c ? `/api/clients/${c.id}` : "/api/clients", c ? "PUT" : "POST", body); router.refresh(); onDone(); }
    catch (x) { setErr(errMessage(locale, x instanceof ApiError ? x.code : "internal")); setBusy(false); }
  }
  async function remove() {
    if (!c || !confirm(t.confirmDelete)) return;
    await api(`/api/clients/${c.id}`, "DELETE"); router.refresh(); onDone();
  }
  const id = c?.id ?? "new";
  return (
    <form className="card stack" onSubmit={submit}>
      <div className="grid2">
        <div className="f"><label htmlFor={`n-${id}`}>{t.name}</label><input id={`n-${id}`} name="name" className="in" defaultValue={c?.name} required maxLength={160} /></div>
        <div className="f"><label htmlFor={`c-${id}`}>{t.company}</label><input id={`c-${id}`} name="company" className="in" defaultValue={c?.company} maxLength={160} /></div>
        <div className="f"><label htmlFor={`e-${id}`}>{t.email}</label><input id={`e-${id}`} name="email" type="email" className="in" defaultValue={c?.email} /></div>
        <div className="f"><label htmlFor={`p-${id}`}>{t.phone}</label><input id={`p-${id}`} name="phone" className="in" defaultValue={c?.phone} inputMode="tel" /></div>
        <div className="f"><label htmlFor={`d-${id}`}>{tx(locale).clientDocument}</label><input id={`d-${id}`} name="document" className="in num" defaultValue={c?.document} inputMode="numeric" maxLength={20} /></div>
      </div>
      <div className="f"><label htmlFor={`o-${id}`}>{t.notes}</label><textarea id={`o-${id}`} name="notes" className="in" defaultValue={c?.notes} /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row">
        <button className="btn btn-primary" disabled={busy}>{t.save}</button>
        <button type="button" className="btn btn-ghost" onClick={onDone}>{t.cancel}</button>
        {c && <button type="button" className="btn btn-danger" style={{ marginLeft: "auto" }} onClick={remove}>{t.delete}</button>}
      </div>
    </form>
  );
}

export function ClientsManager({ clients, locale }: { clients: C[]; locale: Locale }) {
  const t = tr(locale);
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-head">
        <h1>{t.clientsTitle}</h1>
        <button className="btn btn-primary" onClick={() => setEditing("new")}><Plus aria-hidden="true" />{t.newClient}</button>
      </div>
      {editing === "new" && <ClientForm locale={locale} onDone={() => setEditing(null)} />}
      {clients.length === 0 && editing !== "new" ? (
        <div className="empty"><span className="ibox"><Users aria-hidden="true" /></span><h2>{t.noClients}</h2><p className="muted" style={{ maxWidth: 420 }}>{t.noClientsBody}</p></div>
      ) : (
        <div className="list">
          {clients.map((c) => editing === c.id ? <ClientForm key={c.id} c={c} locale={locale} onDone={() => setEditing(null)} /> : (
            <button key={c.id} className="item" style={{ textAlign: "left", cursor: "pointer", font: "inherit" }} onClick={() => setEditing(c.id)}>
              <span><span className="t">{c.name}</span><span className="s" style={{ display: "block" }}>{[c.company, c.email].filter(Boolean).join(" · ") || "—"}</span></span>
              <span className="s">{t.proposalsCount(c.proposals)}</span>
            </button>
          ))}
        </div>
      )}
      <CsvImport kind="clients" locale={locale} help={t.csvHelpClients} />
    </div>
  );
}

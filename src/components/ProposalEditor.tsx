"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Download, Plus, Send, Trash2 } from "lucide-react";
import { MoneyInput, PctInput, QtyInput } from "./Inputs";
import { buildPdf, PdfPreview } from "./PdfPreview";
import { StatusPill } from "./StatusPill";
import { api, ApiError } from "@/lib/client";
import { followUpMessage } from "@/lib/followup";
import { dateFmt, errMessage, tr } from "@/lib/i18n";
import { calculate, formatMoney } from "@/lib/money";
import type { DocProps } from "@/lib/pdf/ProposalDocument";
import type { ProposalView, EventView } from "@/lib/service/proposals";
import type { CatalogRow } from "@/lib/service/library";
import type { Locale, ProposalData } from "@/lib/types";

type Props = {
  proposal: ProposalView;
  events: EventView[];
  comments: { version: number; author: string; body: string; at: string }[];
  clients: { id: string; name: string; company: string; email: string }[];
  catalog: CatalogRow[];
  locale: Locale;
  issuer: { name: string; email: string };
  base: string;
  acceptance: { name: string; at: string; hash: string } | null;
};

const strip = (d: ProposalView["latest"]["data"]): ProposalData => { const { snapshot: _s, ...rest } = d; void _s; return rest; };

export function ProposalEditor({ proposal, events, comments, clients, catalog, locale, issuer, base, acceptance }: Props) {
  const t = tr(locale);
  const router = useRouter();
  const v = proposal.latest;
  const draft = v.status === "rascunho";
  const [data, setData] = useState<ProposalData>(() => strip(v.data));
  const [clientId, setClientId] = useState(proposal.client?.id ?? "");
  const [save, setSave] = useState<"saved" | "saving" | "error">("saved");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [copied, setCopied] = useState(false);
  const [tplName, setTplName] = useState("");
  const [catalogPick, setCatalogPick] = useState("");
  const [clientList, setClientList] = useState(clients);
  const [newClient, setNewClient] = useState<{ name: string; email: string } | null>(null);
  const first = useRef(true);
  const link = v.token ? `${base}/p/${v.token}` : "";

  const set = useCallback(<K extends keyof ProposalData>(k: K, val: ProposalData[K]) => setData((d) => ({ ...d, [k]: val })), []);
  const setItem = (i: number, patch: Partial<ProposalData["items"][number]>) => setData((d) => ({ ...d, items: d.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));

  // autosave do rascunho
  useEffect(() => {
    if (!draft) return;
    if (first.current) { first.current = false; return; }
    setSave("saving");
    const id = setTimeout(async () => {
      try { await api(`/api/proposals/${proposal.id}`, "PUT", { data, clientId: clientId || null }); setSave("saved"); }
      catch { setSave("error"); }
    }, 700);
    return () => clearTimeout(id);
  }, [data, clientId, draft, proposal.id]);

  const calc = useMemo(() => calculate({ items: data.items, discount: data.discount, tax: data.tax, installments: data.installments, entry: data.entry }), [data]);
  const client = clientList.find((c) => c.id === clientId);
  const money = (c: number) => formatMoney(c, data.lang);

  const doc: DocProps = {
    data: draft ? data : v.data, number: proposal.number, version: v.version,
    clientName: v.data.snapshot?.client.name ?? client?.name ?? "—", clientCompany: v.data.snapshot?.client.company ?? client?.company,
    issuerName: v.data.snapshot?.issuer.name ?? issuer.name, issuerEmail: v.data.snapshot?.issuer.email ?? issuer.email,
    expiresAt: v.expiresAt, link: link || null, acceptance, draft,
  };

  async function act(fn: () => Promise<unknown>, after?: () => void) {
    setBusy(true); setMsg("");
    try { await fn(); after?.(); router.refresh(); }
    catch (e) { setMsg(errMessage(locale, e instanceof ApiError ? e.code : "internal")); }
    finally { setBusy(false); }
  }

  async function send() {
    if (!clientId) return setMsg(t.sendNeedsClient);
    if (data.items.length === 0) return setMsg(t.sendNeedsItems);
    if (save === "saving") return;
    await act(async () => { await api(`/api/proposals/${proposal.id}`, "PUT", { data, clientId }); await api(`/api/proposals/${proposal.id}/send`, "POST"); });
  }

  async function download() {
    const b = blob ?? (await buildPdf(doc));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = `${(data.title || "proposta").replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}-v${v.version}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  async function copyLink() {
    await navigator.clipboard?.writeText(link).catch(() => {});
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }

  const follow = useMemo(() => followUpMessage({ locale: data.lang, client: v.data.snapshot?.client.name ?? client?.name ?? "", title: data.title, totalCents: v.totalCents, expiresAt: v.expiresAt, link }), [data.lang, data.title, v, client, link]);

  const disc = data.discount;
  const entry = data.entry;

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div className="stack" style={{ gap: 4 }}>
          <Link href="/propostas" className="hint">← {t.proposalsTitle}</Link>
          <h1 style={{ overflowWrap: "anywhere" }}>{data.title || t.editorTitle}</h1>
          <span className="row" style={{ gap: 8 }}>
            <StatusPill status={v.status} locale={locale} />
            <span className="hint">#{proposal.number} · {t.version} {v.version}{v.expiresAt ? ` · ${t.validUntil} ${dateFmt(locale, v.expiresAt)}` : ""}</span>
            {draft && <span className="hint" aria-live="polite" data-testid="save-state">{save === "saving" ? t.saving : save === "error" ? t.saveError : t.saved}</span>}
          </span>
        </div>
        <div className="row">
          <button className="btn" onClick={download}><Download aria-hidden="true" />{t.downloadPdf}</button>
          {draft && <button className="btn btn-primary" onClick={send} disabled={busy}><Send aria-hidden="true" />{t.send}</button>}
        </div>
      </div>
      <div aria-live="polite">{msg && <p className="err" role="alert">{msg}</p>}</div>

      {!draft && <div className="banner">{t.locked}</div>}
      {v.status === "aceita" && acceptance && <div className="banner ok"><b>{t.acceptedBy(acceptance.name)}</b> · {dateFmt(locale, acceptance.at, true)}</div>}
      {v.status === "recusada" && <div className="banner">{t.declinedBecause}: {v.declineReason || "—"}</div>}

      <div className="editor">
        <div className="stack">
          {!draft && (
            <>
              {link && (
                <section className="card stack" aria-labelledby="lk">
                  <h2 id="lk">{t.link}</h2>
                  <div className="linkbox"><code data-testid="public-link">{link}</code><button className="btn btn-sm" onClick={copyLink}><Copy aria-hidden="true" />{copied ? t.linkCopied : t.copyLink}</button></div>
                  <div className="row"><button className="btn btn-sm btn-danger" disabled={busy} onClick={() => act(() => api(`/api/proposals/${proposal.id}/revoke`, "POST"))}>{t.revokeLink}</button></div>
                </section>
              )}
              {(v.status === "vista" || v.status === "enviada") && (
                <section className="card stack" aria-labelledby="fu">
                  <h2 id="fu">{t.followUp}</h2>
                  <textarea className="in" defaultValue={follow} aria-labelledby="fu" />
                  <p className="hint">{t.followUpHelp}</p>
                </section>
              )}
              <section className="card stack" aria-labelledby="act">
                <h2 id="act">{t.versions}</h2>
                <div className="row">
                  {(v.status === "enviada" || v.status === "vista" || v.status === "recusada" || v.status === "expirada") && <button className="btn" disabled={busy} onClick={() => act(() => api(`/api/proposals/${proposal.id}/version`, "POST"))}>{t.newVersion}</button>}
                  {(v.status === "expirada" || v.status === "enviada" || v.status === "vista") && <button className="btn" disabled={busy} onClick={() => act(() => api(`/api/proposals/${proposal.id}/extend`, "POST", {}))}>{t.extendValidity}</button>}
                  <button className="btn" disabled={busy} onClick={() => act(async () => { const p = await api<{ id: string }>(`/api/proposals/${proposal.id}/duplicate`, "POST"); router.push(`/propostas/${p.id}`); })}>{t.duplicate}</button>
                </div>
                <ul className="timeline">{proposal.versions.map((x) => <li key={x.id}><span>{t.version} {x.version}</span><span className="row"><StatusPill status={x.status} locale={locale} /></span></li>)}</ul>
              </section>
            </>
          )}

          {draft && (
            <>
              <section className="card stack sec" aria-labelledby="s-cl">
                <h2 id="s-cl">{t.clientSection}</h2>
                <div className="f"><label htmlFor="client">{t.chooseClient}</label>
                  <select id="client" className="in" value={clientId} onChange={(e) => setClientId(e.target.value)}>
                    <option value="">{t.noClient}</option>
                    {clientList.map((c) => <option key={c.id} value={c.id}>{c.name}{c.company ? ` · ${c.company}` : ""}</option>)}
                  </select></div>
                {newClient ? (
                  <div className="grid2">
                    <div className="f"><label htmlFor="nc-name">{t.name}</label><input id="nc-name" className="in" value={newClient.name} maxLength={160} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} /></div>
                    <div className="f"><label htmlFor="nc-email">{t.email}</label><input id="nc-email" type="email" className="in" value={newClient.email} onChange={(e) => setNewClient({ ...newClient, email: e.target.value })} /></div>
                    <div className="row">
                      <button className="btn btn-sm btn-primary" disabled={!newClient.name.trim() || busy} onClick={() => act(async () => {
                        const c = await api<{ id: string; name: string; company: string; email: string }>("/api/clients", "POST", { name: newClient.name, email: newClient.email });
                        setClientList((l) => [...l, c]); setClientId(c.id); setNewClient(null);
                      })}>{t.save}</button>
                      <button className="btn btn-sm btn-ghost" onClick={() => setNewClient(null)}>{t.cancel}</button>
                    </div>
                  </div>
                ) : <div className="row"><button className="btn btn-sm" onClick={() => setNewClient({ name: "", email: "" })}><Plus aria-hidden="true" />{t.newClient}</button></div>}
                <div className="f"><label htmlFor="title">{t.proposalTitle}</label><input id="title" className="in" value={data.title} maxLength={200} onChange={(e) => set("title", e.target.value)} /></div>
                <div className="f"><label htmlFor="scope">{t.scope}</label><textarea id="scope" className="in" value={data.scope} maxLength={8000} onChange={(e) => set("scope", e.target.value)} /></div>
              </section>

              <section className="card stack sec" aria-labelledby="s-it">
                <h2 id="s-it">{t.valuesSection}</h2>
                {data.items.map((it, i) => (
                  <div className="itemrow" key={i} data-testid="item-row">
                    <div className="row" style={{ flexWrap: "nowrap" }}>
                      <input aria-label={`${t.itemName} ${i + 1}`} className="in" style={{ flex: 1 }} value={it.name} maxLength={200} onChange={(e) => setItem(i, { name: e.target.value })} />
                      <button className="btn btn-sm btn-ghost" aria-label={`${t.delete} ${it.name || i + 1}`} onClick={() => set("items", data.items.filter((_, j) => j !== i))}><Trash2 aria-hidden="true" /></button>
                    </div>
                    <input aria-label={`${t.description} ${i + 1}`} className="in" placeholder={t.description} value={it.description ?? ""} maxLength={1000} onChange={(e) => setItem(i, { description: e.target.value })} />
                    <div className="line" style={{ gridTemplateColumns: "72px 1fr 1.3fr" }}>
                      <QtyInput qtyH={it.qtyH} label={`${t.quantity} ${i + 1}`} onChange={(q) => setItem(i, { qtyH: q })} />
                      <input aria-label={`${t.unit} ${i + 1}`} className="in" placeholder={t.unit} value={it.unit ?? ""} maxLength={20} onChange={(e) => setItem(i, { unit: e.target.value })} />
                      <MoneyInput cents={it.priceCents} label={`${t.price} ${i + 1}`} locale={locale} onChange={(c) => setItem(i, { priceCents: c })} />
                    </div>
                    <div className="hint num" style={{ textAlign: "right" }}>{money(calc.lines[i]?.totalCents ?? 0)}</div>
                  </div>
                ))}
                <div className="row">
                  <select aria-label={t.addFromCatalog} className="in" style={{ flex: 1, minWidth: 180 }} value={catalogPick} onChange={(e) => {
                    const c = catalog.find((x) => x.id === e.target.value);
                    if (c) set("items", [...data.items, { name: c.name, description: c.description, unit: c.unit, qtyH: 100, priceCents: c.priceCents }]);
                    setCatalogPick("");
                  }}>
                    <option value="">{t.addFromCatalog}</option>
                    {catalog.map((c) => <option key={c.id} value={c.id}>{c.name} · {formatMoney(c.priceCents, locale)}</option>)}
                  </select>
                  <button className="btn" onClick={() => set("items", [...data.items, { name: "", description: "", unit: "", qtyH: 100, priceCents: 0 }])}><Plus aria-hidden="true" />{t.addBlank}</button>
                </div>

                <div className="grid2">
                  <div className="f"><label htmlFor="dtype">{t.discount}</label>
                    <select id="dtype" className="in" value={disc.type} onChange={(e) => set("discount", e.target.value === "pct" ? { type: "pct", bp: 0 } : e.target.value === "fixed" ? { type: "fixed", cents: 0 } : { type: "none" })}>
                      <option value="none">{t.discountNone}</option><option value="pct">{t.discountPct}</option><option value="fixed">{t.discountFixed}</option>
                    </select></div>
                  {disc.type === "pct" && <div className="f"><label htmlFor="dval">{t.discount} (%)</label><PctInput id="dval" label={t.discount} bp={disc.bp} onChange={(bp) => set("discount", { type: "pct", bp })} /></div>}
                  {disc.type === "fixed" && <div className="f"><label htmlFor="dval">{t.discount}</label><MoneyInput id="dval" cents={disc.cents} locale={locale} onChange={(cents) => set("discount", { type: "fixed", cents })} /></div>}
                </div>
                <div className="grid2">
                  <div className="f"><label htmlFor="taxr">{t.taxRate}</label><PctInput id="taxr" label={t.taxRate} bp={data.tax.bp} onChange={(bp) => set("tax", { ...data.tax, bp })} /></div>
                  <div className="f"><label htmlFor="taxm">{t.tax}</label>
                    <select id="taxm" className="in" value={data.tax.mode} onChange={(e) => set("tax", { ...data.tax, mode: e.target.value as "added" | "included" })}>
                      <option value="added">{t.taxAdded}</option><option value="included">{t.taxIncluded}</option>
                    </select></div>
                </div>

                <div className="totals num" data-testid="totals">
                  <div><span>{t.subtotal}</span><span>{money(calc.subtotalCents)}</span></div>
                  {calc.discountCents > 0 && <div><span>{t.discount}</span><span>− {money(calc.discountCents)}</span></div>}
                  {calc.taxCents > 0 && <div><span>{t.tax}</span><span>{data.tax.mode === "added" ? "+ " : ""}{money(calc.taxCents)}</span></div>}
                  <div className="grand"><span>{t.total}</span><span data-testid="total">{money(calc.totalCents)}</span></div>
                  {data.installments > 1 && <div className="muted"><span>{t.installments}</span><span>{t.perInstallment(data.installments, money(calc.installments[0]))}</span></div>}
                </div>
              </section>

              <section className="card stack sec" aria-labelledby="s-cond">
                <h2 id="s-cond">{t.conditionsSection}</h2>
                <div className="grid2">
                  <div className="f"><label htmlFor="inst">{t.installments}</label><input id="inst" type="number" min={1} max={48} className="in num" value={data.installments} onChange={(e) => set("installments", Math.min(48, Math.max(1, Math.floor(Number(e.target.value) || 1))))} /></div>
                  <div className="f"><label htmlFor="valid">{t.validityDays}</label><input id="valid" type="number" min={1} max={365} className="in num" value={data.validityDays} onChange={(e) => set("validityDays", Math.min(365, Math.max(1, Math.floor(Number(e.target.value) || 1))))} /></div>
                  <div className="f"><label htmlFor="etype">{t.entry}</label>
                    <select id="etype" className="in" value={entry.type} onChange={(e) => set("entry", e.target.value === "pct" ? { type: "pct", bp: 3000 } : e.target.value === "fixed" ? { type: "fixed", cents: 0 } : { type: "none" })}>
                      <option value="none">{t.entryNone}</option><option value="pct">{t.discountPct}</option><option value="fixed">{t.discountFixed}</option>
                    </select></div>
                  {entry.type === "pct" && <div className="f"><label htmlFor="eval">{t.entry} (%)</label><PctInput id="eval" label={t.entry} bp={entry.bp} onChange={(bp) => set("entry", { type: "pct", bp })} /></div>}
                  {entry.type === "fixed" && <div className="f"><label htmlFor="eval">{t.entry}</label><MoneyInput id="eval" cents={entry.cents} locale={locale} onChange={(cents) => set("entry", { type: "fixed", cents })} /></div>}
                </div>
                <div className="f"><label htmlFor="terms">{t.terms}</label><textarea id="terms" className="in" value={data.terms} maxLength={8000} onChange={(e) => set("terms", e.target.value)} /></div>
              </section>

              <section className="card stack sec" aria-labelledby="s-pdf">
                <h2 id="s-pdf">{t.pdfSection}</h2>
                <div className="row">
                  <div className="stack" style={{ gap: 6 }}><span className="lbl">{t.language}</span>
                    <div className="seg" role="group" aria-label={t.language}>
                      <button aria-pressed={data.lang === "pt-BR"} onClick={() => set("lang", "pt-BR")}>PT</button>
                      <button aria-pressed={data.lang === "en"} onClick={() => set("lang", "en")}>EN</button>
                    </div></div>
                  <div className="stack" style={{ gap: 6 }}><span className="lbl">{t.palette}</span>
                    <div className="seg" role="group" aria-label={t.palette}>
                      <button aria-pressed={data.palette === "papel"} onClick={() => set("palette", "papel")}>{t.paletteMain}</button>
                      <button aria-pressed={data.palette === "tinta"} onClick={() => set("palette", "tinta")}>{t.paletteDark}</button>
                    </div></div>
                </div>
                <p className="hint">{t.sendHelp}</p>
              </section>
            </>
          )}

          <section className="card stack" aria-labelledby="hist">
            <h2 id="hist">{t.history}</h2>
            <ul className="timeline">
              {events.map((e) => <li key={e.id}><span>{(t as unknown as Record<string, string>)[`ev_${e.type}`] ?? e.type}{e.version ? ` (v${e.version})` : ""}</span><span className="hint num">{dateFmt(locale, e.at, true)}</span></li>)}
            </ul>
          </section>

          {comments.length > 0 && (
            <section className="card stack" aria-labelledby="cm">
              <h2 id="cm">{t.comments}</h2>
              <ul className="timeline">{comments.map((c, i) => <li key={i}><span><b>{c.author}</b>: {c.body}</span><span className="hint num">{dateFmt(locale, c.at, true)}</span></li>)}</ul>
            </section>
          )}

          <section className="card stack" aria-labelledby="more">
            <h2 id="more">{t.saveAsTemplate}</h2>
            <div className="row">
              <input aria-label={t.templateName} className="in" style={{ flex: 1, minWidth: 180 }} placeholder={t.templateName} value={tplName} onChange={(e) => setTplName(e.target.value)} />
              <button className="btn" disabled={busy || !tplName.trim()} onClick={() => act(() => api(`/api/proposals/${proposal.id}/template`, "POST", { name: tplName }), () => setTplName(""))}>{t.saveAsTemplate}</button>
            </div>
            {draft && proposal.versions.length === 1 && <div className="row"><button className="btn btn-danger btn-sm" onClick={() => { if (confirm(t.confirmDelete)) act(async () => { await api(`/api/proposals/${proposal.id}`, "DELETE"); router.push("/propostas"); }); }}>{t.delete}</button></div>}
          </section>
        </div>

        <PdfPreview doc={doc} locale={locale} onBlob={(b) => setBlob(b)} />
      </div>
    </div>
  );
}

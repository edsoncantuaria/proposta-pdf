"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "@/components/ui/api";
import { useToast } from "@/components/ui/Toaster";
import { uiStrings } from "@/lib/i18n";
import { money } from "@/lib/format";
import { CURRENCIES, LIMITS, computeTotals, effectiveItems, type Proposal, type ProposalItem } from "@/lib/proposal";

export interface CatalogOption {
  id: number;
  sku: string;
  name: string;
  description: string;
  unit: string;
  priceCents: number;
}

const ERR = uiStrings("pt").errors as Record<string, string>;
const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 8);

function Field({ id, label, error, hint, children, span }: { id: string; label: string; error?: string; hint?: string; children: ReactNode; span?: boolean }) {
  return (
    <div className={`field${span ? " span" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <p className="err" id={`${id}-e`}>{error}</p>}
    </div>
  );
}

export function ProposalEditor({
  proposalId, initial, catalog, tableName, locked, version, aiAvailable,
}: {
  proposalId: number;
  initial: Proposal;
  catalog: CatalogOption[];
  tableName: string;
  locked: boolean;
  version: number;
  aiAvailable: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [p, setP] = useState<Proposal>(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [pick, setPick] = useState("");
  const [ai, setAi] = useState<{ kind: "intro" | "terms"; brief: string; busy: boolean; error: string | null } | null>(null);
  const dirty = useMemo(() => JSON.stringify(p) !== JSON.stringify(saved), [p, saved]);
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  const set = (patch: Partial<Proposal>) => setP((x) => ({ ...x, ...patch }));
  const setItem = (i: number, patch: Partial<ProposalItem>) => setP((x) => ({ ...x, items: x.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));
  const err = (path: string) => (errors[path] ? ERR[errors[path]!] ?? errors[path] : undefined);
  const a11y = (id: string, path: string) => ({ id, "aria-invalid": errors[path] ? (true as const) : undefined, "aria-describedby": errors[path] ? `${id}-e` : undefined });
  const toNum = (v: string) => (v === "" ? Number.NaN : Number(v));

  const totals = useMemo(() => {
    const safe = (items: ProposalItem[]) => items.map((i) => ({ ...i, quantity: i.quantity || 0, unitPrice: i.unitPrice || 0 }));
    const required = computeTotals(safe(effectiveItems(p.items, null)), p.downPaymentPercent || 0);
    const all = computeTotals(safe(p.items), p.downPaymentPercent || 0);
    return { required, optionalCents: all.totalCents - required.totalCents };
  }, [p.items, p.downPaymentPercent]);

  const save = useCallback(
    async (after?: "view") => {
      setBusy(true);
      setErrors({});
      setFormError(null);
      const r = await api<{ version: number; created: boolean }>(`/api/proposals/${proposalId}`, "PUT", { content: p, note });
      setBusy(false);
      if (!r.ok) {
        setErrors(r.data.fields ?? {});
        setFormError(r.data.message ?? "Não foi possível salvar.");
        requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
        return;
      }
      setSaved(p);
      setNote("");
      toast({ message: r.data.created ? `Versão ${r.data.version} criada. A anterior ficou preservada.` : "Rascunho salvo." });
      if (after === "view") router.push(`/painel/propostas/${proposalId}`);
      else router.refresh();
    },
    [p, note, proposalId, router, toast],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [save]);

  function addFromCatalog() {
    const c = catalog.find((x) => String(x.id) === pick);
    if (!c) return;
    set({ items: [...p.items, { id: newId(), description: c.name, details: c.description, quantity: 1, unitPrice: c.priceCents / 100 }] });
    setPick("");
  }
  const move = (i: number, d: -1 | 1) => {
    const items = [...p.items];
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    [items[i], items[j]] = [items[j]!, items[i]!];
    set({ items });
  };

  async function askAi() {
    if (!ai) return;
    setAi({ ...ai, busy: true, error: null });
    const r = await api<{ text: string; remainingCalls: number }>("/api/ai/draft", "POST", { kind: ai.kind, brief: ai.brief, title: p.title, client: p.client.name });
    if (!r.ok) return setAi({ ...ai, busy: false, error: r.data.message ?? "Não foi possível gerar o rascunho." });
    if (ai.kind === "intro") set({ intro: r.data.text.slice(0, 1200) });
    else set({ terms: r.data.text.split("\n").map((l) => l.replace(/^[-•\d.\s]+/, "").trim()).filter(Boolean).slice(0, LIMITS.terms) });
    toast({ message: `Rascunho inserido. Revise antes de enviar (restam ${r.data.remainingCalls} hoje).` });
    setAi(null);
  }

  return (
    <div className="cols main-side">
      <form noValidate onSubmit={(e) => { e.preventDefault(); void save(); }} aria-label="Editor da proposta">
        {formError && <p className="form-error" role="alert">{formError}</p>}
        {locked && <p className="hint-box">A versão {version} já foi enviada e está travada. Ao salvar, criamos a versão {version + 1} e a anterior fica preservada para comparação.</p>}

        <fieldset>
          <legend>Cliente e emissão</legend>
          <div className="grid">
            <Field id="c-name" label="Cliente" error={err("client.name")}><input {...a11y("c-name", "client.name")} value={p.client.name} onChange={(e) => set({ client: { ...p.client, name: e.target.value } })} /></Field>
            <Field id="c-contact" label="Contato" error={err("client.contact")}><input {...a11y("c-contact", "client.contact")} value={p.client.contact} onChange={(e) => set({ client: { ...p.client, contact: e.target.value } })} /></Field>
            <Field id="c-email" label="E-mail do cliente" error={err("client.email")} hint="O envio manda o link para este endereço."><input {...a11y("c-email", "client.email")} type="email" value={p.client.email} onChange={(e) => set({ client: { ...p.client, email: e.target.value } })} /></Field>
            <Field id="i-name" label="Emitente" error={err("issuer.name")}><input {...a11y("i-name", "issuer.name")} value={p.issuer.name} onChange={(e) => set({ issuer: { ...p.issuer, name: e.target.value } })} /></Field>
            <Field id="i-email" label="E-mail do emitente" error={err("issuer.email")}><input {...a11y("i-email", "issuer.email")} type="email" value={p.issuer.email} onChange={(e) => set({ issuer: { ...p.issuer, email: e.target.value } })} /></Field>
            <Field id="p-date" label="Emitida em" error={err("issuedOn")}><input {...a11y("p-date", "issuedOn")} type="date" value={p.issuedOn} onChange={(e) => set({ issuedOn: e.target.value })} /></Field>
            <Field id="p-valid" label="Validade (dias)" error={err("validDays")} hint="Depois disso o link para de aceitar resposta."><input {...a11y("p-valid", "validDays")} type="number" inputMode="numeric" value={Number.isNaN(p.validDays) ? "" : p.validDays} onChange={(e) => set({ validDays: toNum(e.target.value) })} /></Field>
            <Field id="p-cur" label="Moeda"><select id="p-cur" value={p.currency} onChange={(e) => set({ currency: e.target.value as Proposal["currency"] })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          </div>
        </fieldset>

        <fieldset>
          <legend>Apresentação</legend>
          <div className="grid">
            <Field id="p-title" label="Título" error={err("title")} span><input {...a11y("p-title", "title")} value={p.title} onChange={(e) => set({ title: e.target.value })} /></Field>
            <Field id="p-intro" label="Texto de abertura" error={err("intro")} hint={`${p.intro.length}/1200 caracteres. Fale do resultado para o cliente, não da sua empresa.`} span>
              <textarea {...a11y("p-intro", "intro")} value={p.intro} onChange={(e) => set({ intro: e.target.value })} />
            </Field>
          </div>
          {aiAvailable && (
            <div style={{ marginTop: ".75rem" }}>
              {!ai ? (
                <button type="button" className="btn sm" onClick={() => setAi({ kind: "intro", brief: "", busy: false, error: null })}>Rascunhar texto com IA</button>
              ) : (
                <div className="panel stack" role="group" aria-label="Rascunho com IA">
                  <div className="field">
                    <label htmlFor="ai-kind">O que rascunhar</label>
                    <select id="ai-kind" value={ai.kind} onChange={(e) => setAi({ ...ai, kind: e.target.value as "intro" | "terms" })}><option value="intro">Texto de abertura</option><option value="terms">Condições comerciais</option></select>
                  </div>
                  <div className="field">
                    <label htmlFor="ai-brief">Descreva o serviço em uma ou duas frases</label>
                    <textarea id="ai-brief" value={ai.brief} maxLength={600} onChange={(e) => setAi({ ...ai, brief: e.target.value })} />
                    <span className="hint">Enviamos só esta descrição, o título e o nome do cliente. Nunca e-mail, preço ou telefone.</span>
                  </div>
                  {ai.error && <p className="form-error" role="alert">{ai.error}</p>}
                  <div className="row">
                    <button type="button" className="btn primary sm" disabled={ai.busy} onClick={askAi}>{ai.busy ? "Gerando…" : "Gerar rascunho"}</button>
                    <button type="button" className="btn quiet sm" onClick={() => setAi(null)}>Cancelar</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </fieldset>

        <fieldset>
          <legend>Itens e valores</legend>
          <p className="muted" style={{ marginTop: 0 }}>Itens marcados como opcionais ficam fora do total até o cliente escolher no link. Preços do catálogo seguem a tabela “{tableName}”.</p>
          {errors.items && <p className="err">{ERR.items}</p>}
          {p.items.map((it, i) => (
            <div className={`item-card${it.optional ? " optional" : ""}`} key={it.id ?? i}>
              <div className="item-head">
                <h3>Item {i + 1}{it.optional ? " · opcional" : ""}</h3>
                <span className="row">
                  <button type="button" className="btn quiet sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir item ${i + 1}`}>Subir</button>
                  <button type="button" className="btn quiet sm" onClick={() => move(i, 1)} disabled={i === p.items.length - 1} aria-label={`Descer item ${i + 1}`}>Descer</button>
                  {p.items.length > 1 && <button type="button" className="btn quiet sm" onClick={() => set({ items: p.items.filter((_, j) => j !== i) })} aria-label={`Remover item ${i + 1}`}>Remover</button>}
                </span>
              </div>
              <div className="grid">
                <Field id={`it-${i}-d`} label="Descrição" error={err(`items.${i}.description`)} span><input {...a11y(`it-${i}-d`, `items.${i}.description`)} value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} /></Field>
                <Field id={`it-${i}-x`} label="Detalhe" error={err(`items.${i}.details`)} span><input {...a11y(`it-${i}-x`, `items.${i}.details`)} value={it.details} onChange={(e) => setItem(i, { details: e.target.value })} /></Field>
                <Field id={`it-${i}-q`} label="Quantidade" error={err(`items.${i}.quantity`)}><input {...a11y(`it-${i}-q`, `items.${i}.quantity`)} type="number" inputMode="numeric" value={Number.isNaN(it.quantity) ? "" : it.quantity} onChange={(e) => setItem(i, { quantity: toNum(e.target.value) })} /></Field>
                <Field id={`it-${i}-p`} label={`Preço unitário (${p.currency})`} error={err(`items.${i}.unitPrice`)}><input {...a11y(`it-${i}-p`, `items.${i}.unitPrice`)} type="number" inputMode="decimal" step="0.01" value={Number.isNaN(it.unitPrice) ? "" : it.unitPrice} onChange={(e) => setItem(i, { unitPrice: toNum(e.target.value) })} /></Field>
                <div className="field" style={{ justifyContent: "flex-end" }}>
                  <label className="check"><input type="checkbox" checked={!!it.optional} onChange={(e) => setItem(i, { optional: e.target.checked })} /> Opcional (o cliente decide)</label>
                </div>
              </div>
            </div>
          ))}
          <div className="picker">
            {catalog.length > 0 && (
              <>
                <div className="field grow">
                  <label htmlFor="pick">Adicionar do catálogo</label>
                  <select id="pick" value={pick} onChange={(e) => setPick(e.target.value)}>
                    <option value="">Escolha um item…</option>
                    {catalog.map((c) => <option key={c.id} value={c.id}>{c.sku} · {c.name} · {money(c.priceCents, p.currency)}/{c.unit}</option>)}
                  </select>
                </div>
                <button type="button" className="btn" onClick={addFromCatalog} disabled={!pick}>Adicionar</button>
              </>
            )}
            {p.items.length < LIMITS.items && <button type="button" className="btn" onClick={() => set({ items: [...p.items, { id: newId(), description: "", details: "", quantity: 1, unitPrice: 0 }] })}>Item em branco</button>}
          </div>
        </fieldset>

        <fieldset>
          <legend>Prazo e condições</legend>
          <div className="grid">
            <Field id="p-dead" label="Prazo de entrega" error={err("deadline")} span><input {...a11y("p-dead", "deadline")} value={p.deadline} onChange={(e) => set({ deadline: e.target.value })} /></Field>
            <Field id="p-down" label="Entrada (%)" error={err("downPaymentPercent")}><input {...a11y("p-down", "downPaymentPercent")} type="number" inputMode="numeric" value={Number.isNaN(p.downPaymentPercent) ? "" : p.downPaymentPercent} onChange={(e) => set({ downPaymentPercent: toNum(e.target.value) })} /></Field>
            <Field id="p-terms" label="Condições (uma por linha)" error={errors.terms ? ERR.terms : err("terms.0")} hint="Até 12 linhas de 240 caracteres." span>
              <textarea id="p-terms" aria-invalid={errors.terms ? true : undefined} value={p.terms.join("\n")} onChange={(e) => set({ terms: e.target.value.split("\n") })} onBlur={() => set({ terms: p.terms.filter((l) => l.trim() !== "") })} />
            </Field>
          </div>
          {aiAvailable && !ai && <button type="button" className="btn sm" style={{ marginTop: ".5rem" }} onClick={() => setAi({ kind: "terms", brief: "", busy: false, error: null })}>Rascunhar condições com IA</button>}
        </fieldset>

        <fieldset>
          <legend>Aparência do PDF</legend>
          <div className="segmented" role="radiogroup" aria-label="Paleta do PDF">
            <label><input type="radio" name="palette" checked={p.palette === "paper"} onChange={() => set({ palette: "paper" })} />Papel (claro)</label>
            <label><input type="radio" name="palette" checked={p.palette === "ink"} onChange={() => set({ palette: "ink" })} />Tinta (escuro)</label>
          </div>
        </fieldset>

        <div className="sticky-actions">
          {locked && (
            <div className="field grow" style={{ margin: 0 }}>
              <label htmlFor="v-note" className="sr">Nota da versão</label>
              <input id="v-note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder={`O que mudou na versão ${version + 1}? (opcional)`} />
            </div>
          )}
          <button type="submit" className="btn" disabled={busy || !dirty} aria-busy={busy}>{busy ? "Salvando…" : "Salvar"}</button>
          <button type="button" className="btn primary" disabled={busy} onClick={() => void save("view")}>Salvar e ver proposta</button>
          <Link className="btn quiet" href={`/painel/propostas/${proposalId}`}>Voltar</Link>
          <span className="footnote" aria-live="polite">{dirty ? "Alterações não salvas · Ctrl+S" : "Tudo salvo"}</span>
        </div>
      </form>

      <aside className="editor-total" aria-label="Resumo dos valores">
        <p className="eyebrow">Total obrigatório</p>
        <p className="total" aria-live="polite" style={{ marginBottom: ".5rem" }}>{money(totals.required.totalCents, p.currency)}</p>
        {totals.optionalCents > 0 && <p className="muted" style={{ marginTop: 0 }}>+ {money(totals.optionalCents, p.currency)} em opcionais que o cliente pode incluir.</p>}
        {p.downPaymentPercent > 0 && <p className="muted" style={{ margin: 0 }}>Entrada de {p.downPaymentPercent}%: {money(totals.required.downPaymentCents, p.currency)}<br />Saldo: {money(totals.required.balanceCents, p.currency)}</p>}
        <p className="footnote">{p.items.length} {p.items.length === 1 ? "item" : "itens"} · {p.items.filter((i) => i.optional).length} opcionais</p>
      </aside>
    </div>
  );
}

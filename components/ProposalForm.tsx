"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { blankProposal, exampleProposal } from "@/lib/example";
import { downloadPdf } from "@/lib/download";
import type { Locale, UiStrings } from "@/lib/i18n";
import { CURRENCIES, LIMITS, computeTotals, formatMoney, validateProposal, type Proposal } from "@/lib/proposal";
import { saveRecent, useRecent } from "@/lib/store";

type Errors = Record<string, string>;

function Field({
  id, label, error, hint, children, span,
}: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode; span?: boolean }) {
  return (
    <div className={`field${span ? " span" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <span className="hint" id={`${id}-h`}>{hint}</span>}
      {error && <p className="err" id={`${id}-e`}>{error}</p>}
    </div>
  );
}

export function ProposalForm({ locale, ui }: { locale: Locale; ui: UiStrings }) {
  const router = useRouter();
  const recent = useRecent();
  const [p, setP] = useState<Proposal>(() => exampleProposal(locale));
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const err = (path: string) => {
    const code = errors[path] as keyof UiStrings["errors"] | undefined;
    return code ? ui.errors[code] : undefined;
  };
  const a11y = (id: string, path: string) => ({
    id,
    "aria-invalid": errors[path] ? (true as const) : undefined,
    "aria-describedby": errors[path] ? `${id}-e` : undefined,
  });

  const totals = useMemo(() => computeTotals(p.items.map((i) => ({ ...i, quantity: i.quantity || 0, unitPrice: i.unitPrice || 0 })), p.downPaymentPercent || 0), [p.items, p.downPaymentPercent]);
  const set = (patch: Partial<Proposal>) => setP((x) => ({ ...x, ...patch }));
  const setItem = (i: number, patch: Partial<Proposal["items"][number]>) =>
    setP((x) => ({ ...x, items: x.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));
  const toNum = (v: string) => (v === "" ? NaN : Number(v));

  const check = (): Proposal | null => {
    const r = validateProposal(p);
    if (r.ok) {
      setErrors({});
      return r.data;
    }
    setErrors(r.errors);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
    return null;
  };

  const onPreview = () => {
    const data = check();
    if (data) router.push(`/${locale}/preview?id=${saveRecent(locale, data)}`);
  };
  const onDownload = async () => {
    const data = check();
    if (!data) return;
    setBusy(true);
    setFailed(false);
    setFailed((await downloadPdf(data, locale)) !== null);
    setBusy(false);
  };

  return (
    <div className="layout">
      <form noValidate onSubmit={(e) => { e.preventDefault(); onPreview(); }}>
        <div className="bar">
          <button type="button" className="btn" onClick={() => { setP(exampleProposal(locale)); setErrors({}); }}>{ui.loadExample}</button>
          <button type="button" className="btn quiet" onClick={() => { setP(blankProposal(locale)); setErrors({}); }}>{ui.reset}</button>
        </div>

        <fieldset>
          <legend>{ui.sectionIssuer}</legend>
          <div className="grid">
            <Field id="i-name" label={ui.fIssuerName} error={err("issuer.name")}>
              <input {...a11y("i-name", "issuer.name")} value={p.issuer.name} onChange={(e) => set({ issuer: { ...p.issuer, name: e.target.value } })} autoComplete="organization" />
            </Field>
            <Field id="i-email" label={ui.fEmail} error={err("issuer.email")}>
              <input {...a11y("i-email", "issuer.email")} type="email" value={p.issuer.email} onChange={(e) => set({ issuer: { ...p.issuer, email: e.target.value } })} />
            </Field>
            <Field id="i-phone" label={ui.fPhone} error={err("issuer.phone")}>
              <input {...a11y("i-phone", "issuer.phone")} value={p.issuer.phone} onChange={(e) => set({ issuer: { ...p.issuer, phone: e.target.value } })} />
            </Field>
            <Field id="i-tax" label={ui.fTaxId} error={err("issuer.taxId")}>
              <input {...a11y("i-tax", "issuer.taxId")} value={p.issuer.taxId} onChange={(e) => set({ issuer: { ...p.issuer, taxId: e.target.value } })} />
            </Field>
          </div>
        </fieldset>

        <fieldset>
          <legend>{ui.sectionClient}</legend>
          <div className="grid">
            <Field id="c-name" label={ui.fClientName} error={err("client.name")}>
              <input {...a11y("c-name", "client.name")} value={p.client.name} onChange={(e) => set({ client: { ...p.client, name: e.target.value } })} />
            </Field>
            <Field id="c-contact" label={ui.fClientContact} error={err("client.contact")}>
              <input {...a11y("c-contact", "client.contact")} value={p.client.contact} onChange={(e) => set({ client: { ...p.client, contact: e.target.value } })} />
            </Field>
            <Field id="c-email" label={ui.fClientEmail} error={err("client.email")}>
              <input {...a11y("c-email", "client.email")} type="email" value={p.client.email} onChange={(e) => set({ client: { ...p.client, email: e.target.value } })} />
            </Field>
            <Field id="p-number" label={ui.fNumber} error={err("number")}>
              <input {...a11y("p-number", "number")} value={p.number} onChange={(e) => set({ number: e.target.value })} />
            </Field>
            <Field id="p-date" label={ui.fIssuedOn} error={err("issuedOn")}>
              <input {...a11y("p-date", "issuedOn")} type="date" value={p.issuedOn} onChange={(e) => set({ issuedOn: e.target.value })} />
            </Field>
            <Field id="p-valid" label={ui.fValidDays} error={err("validDays")}>
              <input {...a11y("p-valid", "validDays")} type="number" inputMode="numeric" value={Number.isNaN(p.validDays) ? "" : p.validDays} onChange={(e) => set({ validDays: toNum(e.target.value) })} />
            </Field>
          </div>
        </fieldset>

        <fieldset>
          <legend>{ui.sectionScope}</legend>
          <div className="grid">
            <Field id="p-title" label={ui.fTitle} error={err("title")} span>
              <input {...a11y("p-title", "title")} value={p.title} onChange={(e) => set({ title: e.target.value })} />
            </Field>
            <Field id="p-intro" label={ui.fIntro} error={err("intro")} span>
              <textarea {...a11y("p-intro", "intro")} value={p.intro} onChange={(e) => set({ intro: e.target.value })} />
            </Field>
            <Field id="p-cur" label={ui.fCurrency}>
              <select id="p-cur" value={p.currency} onChange={(e) => set({ currency: e.target.value as Proposal["currency"] })}>
                {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
          </div>
          <div style={{ marginTop: "1.25rem" }}>
            {errors.items && <p className="err">{ui.errors.items}</p>}
            {p.items.map((it, i) => (
              <div className="item" key={i}>
                <div className="item-head">
                  <h3>{ui.itemN} {i + 1}</h3>
                  {p.items.length > 1 && (
                    <button type="button" className="btn quiet" onClick={() => set({ items: p.items.filter((_, j) => j !== i) })}>{ui.removeItem}</button>
                  )}
                </div>
                <div className="grid">
                  <Field id={`it-${i}-d`} label={ui.fItemDescription} error={err(`items.${i}.description`)} span>
                    <input {...a11y(`it-${i}-d`, `items.${i}.description`)} value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} />
                  </Field>
                  <Field id={`it-${i}-x`} label={ui.fItemDetails} error={err(`items.${i}.details`)} span>
                    <input {...a11y(`it-${i}-x`, `items.${i}.details`)} value={it.details} onChange={(e) => setItem(i, { details: e.target.value })} />
                  </Field>
                  <Field id={`it-${i}-q`} label={ui.fItemQty} error={err(`items.${i}.quantity`)}>
                    <input {...a11y(`it-${i}-q`, `items.${i}.quantity`)} type="number" inputMode="numeric" value={Number.isNaN(it.quantity) ? "" : it.quantity} onChange={(e) => setItem(i, { quantity: toNum(e.target.value) })} />
                  </Field>
                  <Field id={`it-${i}-p`} label={ui.fItemPrice} error={err(`items.${i}.unitPrice`)}>
                    <input {...a11y(`it-${i}-p`, `items.${i}.unitPrice`)} type="number" inputMode="decimal" step="0.01" value={Number.isNaN(it.unitPrice) ? "" : it.unitPrice} onChange={(e) => setItem(i, { unitPrice: toNum(e.target.value) })} />
                  </Field>
                </div>
              </div>
            ))}
            {p.items.length < LIMITS.items && (
              <button type="button" className="btn" style={{ marginTop: "1rem" }} onClick={() => set({ items: [...p.items, { description: "", details: "", quantity: 1, unitPrice: 0 }] })}>{ui.addItem}</button>
            )}
          </div>
        </fieldset>

        <fieldset>
          <legend>{ui.sectionTerms}</legend>
          <div className="grid">
            <Field id="p-dead" label={ui.fDeadline} error={err("deadline")} span>
              <input {...a11y("p-dead", "deadline")} value={p.deadline} onChange={(e) => set({ deadline: e.target.value })} />
            </Field>
            <Field id="p-down" label={ui.fDownPayment} error={err("downPaymentPercent")}>
              <input {...a11y("p-down", "downPaymentPercent")} type="number" inputMode="numeric" value={Number.isNaN(p.downPaymentPercent) ? "" : p.downPaymentPercent} onChange={(e) => set({ downPaymentPercent: toNum(e.target.value) })} />
            </Field>
            <Field id="p-terms" label={ui.fTerms} hint={ui.termsHint} error={errors.terms ? ui.errors.terms : err("terms.0")} span>
              <textarea id="p-terms" aria-invalid={errors.terms ? true : undefined} value={p.terms.join("\n")} onChange={(e) => set({ terms: e.target.value.split("\n").filter((l) => l.trim() !== "") })} />
            </Field>
          </div>
        </fieldset>

        <fieldset>
          <legend>{ui.sectionLook}</legend>
          <div className="segmented" role="radiogroup" aria-label={ui.paletteLabel}>
            <label><input type="radio" name="palette" checked={p.palette === "paper"} onChange={() => set({ palette: "paper" })} />{ui.paletteLight}</label>
            <label><input type="radio" name="palette" checked={p.palette === "ink"} onChange={() => set({ palette: "ink" })} />{ui.paletteInk}</label>
          </div>
        </fieldset>
      </form>

      <aside className="aside" aria-label={ui.total}>
        <h2>{ui.total}</h2>
        <p className="total" aria-live="polite">{formatMoney(totals.totalCents, p.currency, locale)}</p>
        {Object.keys(errors).length > 0 && <p className="alert" role="alert">{ui.errorsFix}</p>}
        {failed && <p className="alert" role="alert">{ui.pdfFailed}</p>}
        <div className="actions">
          <button type="button" className="btn" onClick={onPreview}>{ui.preview}</button>
          <button type="button" className="btn primary" onClick={onDownload} disabled={busy}>{busy ? ui.downloading : ui.download}</button>
        </div>
        <div className="recent">
          <h2>{ui.recent}</h2>
          {recent.length === 0 ? <p className="muted">{ui.recentEmpty}</p> : (
            <ul>
              {recent.map((e) => (
                <li key={e.id}>
                  <span className="t">{e.proposal.title}</span>
                  <span className="m">{e.proposal.client.name} · {e.proposal.number}</span>
                  <span className="row"><Link className="btn quiet" href={`/${e.locale}/preview?id=${e.id}`}>{ui.open}</Link></span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}

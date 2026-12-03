"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/components/ui/api";
import { computeTotals, effectiveItems, formatDate, addDays, toCents, type Proposal } from "@/lib/proposal";
import { money, dateTime } from "@/lib/format";

interface Decision {
  decision: "aceita" | "recusada";
  name: string;
  at: string;
  docHash: string;
  selectedIds: string[];
  totalCents: number;
}

const FLUSH_MS = 10_000;

/** Página do cliente: lê, escolhe opcionais (total recalcula), aceita ou recusa. Mede o tempo por seção, sem dado pessoal. */
export function PublicProposal({
  token, content, status, validUntil, decision: initialDecision,
}: {
  token: string;
  content: Proposal;
  status: string;
  validUntil: string | null;
  decision: Decision | null;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set(initialDecision?.selectedIds ?? []));
  const [decision, setDecision] = useState<Decision | null>(initialDecision);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"accept" | "decline" | null>(null);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");

  const open = status === "enviada" || status === "vista";
  const expired = status === "expirada";
  const required = content.items.filter((i) => !i.optional);
  const optionals = content.items.filter((i) => i.optional);
  const { required: reqTotals, chosen } = useMemo(() => {
    const required = computeTotals(effectiveItems(content.items, null), content.downPaymentPercent);
    const chosen = computeTotals(effectiveItems(content.items, selected), content.downPaymentPercent);
    return { required, chosen };
  }, [content, selected]);
  const cur = content.currency;
  const line = (i: Proposal["items"][number]) => toCents(i.unitPrice) * i.quantity;

  // ---- rastreio: abertura + tempo por seção ----
  const viewId = useRef<string | null>(null);
  useEffect(() => {
    if (!open || navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) {
      if (open) void fetch(`/api/public/${token}/track`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      return;
    }
    const acc: Record<string, number> = {};
    const visible = new Set<string>();
    let last = Date.now();
    let alive = true;

    const tick = () => {
      const now = Date.now();
      const dt = now - last;
      last = now;
      if (document.visibilityState === "visible") for (const s of visible) acc[s] = (acc[s] ?? 0) + dt;
    };
    const flush = (beacon = false) => {
      tick();
      if (!viewId.current || Object.keys(acc).length === 0) return;
      const body = JSON.stringify({ viewId: viewId.current, sections: { ...acc } });
      for (const k of Object.keys(acc)) delete acc[k];
      if (beacon && navigator.sendBeacon) navigator.sendBeacon(`/api/public/${token}/track`, new Blob([body], { type: "application/json" }));
      else void fetch(`/api/public/${token}/track`, { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true });
    };

    void (async () => {
      const r = await api<{ viewId?: string; ignored?: boolean }>(`/api/public/${token}/track`, "POST", {});
      if (!alive || !r.ok || !r.data.viewId) return;
      viewId.current = r.data.viewId;
    })();

    const io = new IntersectionObserver(
      (entries) => {
        tick();
        for (const e of entries) {
          const key = (e.target as HTMLElement).dataset.section!;
          if (e.isIntersecting) visible.add(key);
          else visible.delete(key);
        }
      },
      { threshold: 0.4 },
    );
    document.querySelectorAll("[data-section]").forEach((el) => io.observe(el));
    const timer = setInterval(() => flush(), FLUSH_MS);
    const onHide = () => document.visibilityState === "hidden" && flush(true);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", () => flush(true));
    return () => {
      alive = false;
      clearInterval(timer);
      io.disconnect();
      document.removeEventListener("visibilitychange", onHide);
      flush(true);
    };
  }, [open, token]);

  async function accept(e: React.FormEvent) {
    e.preventDefault();
    setBusy("accept");
    setErrors({});
    setFormError(null);
    const r = await api<{ docHash: string; totalCents: number; at: string }>(`/api/public/${token}/accept`, "POST", { name, email, selectedIds: [...selected], confirm });
    setBusy(null);
    if (!r.ok) {
      setErrors(r.data.fields ?? {});
      setFormError(r.data.message ?? "Não foi possível registrar o aceite.");
      if (r.status === 409) router.refresh();
      return;
    }
    setDecision({ decision: "aceita", name, at: r.data.at, docHash: r.data.docHash, selectedIds: [...selected], totalCents: r.data.totalCents });
    router.refresh();
  }

  async function decline() {
    setBusy("decline");
    setFormError(null);
    const r = await api(`/api/public/${token}/decline`, "POST", { name, reason });
    setBusy(null);
    if (!r.ok) return setFormError(r.data.message ?? "Não foi possível registrar a resposta.");
    setDecision({ decision: "recusada", name: name || "Cliente", at: new Date().toISOString(), docHash: "", selectedIds: [], totalCents: 0 });
    router.refresh();
  }

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const until = validUntil ?? addDays(content.issuedOn, content.validDays);
  const locked = !open || !!decision;
  const finalTotal = decision?.decision === "aceita" ? decision.totalCents : chosen.totalCents;

  return (
    <>
      <header className="pub-hero">
        <div className="pub">
          <p className="eyebrow">Proposta {content.number} · {content.issuer.name}</p>
          <h1>{content.title}</h1>
          <div className="meta">
            <span>Para {content.client.name}{content.client.contact ? `, ${content.client.contact}` : ""}</span>
            <span>Emitida em {formatDate(content.issuedOn, "pt")}</span>
            <span>Válida até {formatDate(until, "pt")}</span>
          </div>
          <div className="rule" />
        </div>
      </header>

      <main id="conteudo" className="pub">
        {expired && !decision && (
          <section role="status" className="result bad" style={{ marginTop: "1.5rem" }}>
            <h2>Esta proposta venceu em {formatDate(until, "pt")}</h2>
            <p style={{ margin: 0 }}>Os valores precisam ser reconfirmados. Fale com {content.issuer.name} em <a href={`mailto:${content.issuer.email}`}>{content.issuer.email}</a> para receber uma renovação.</p>
          </section>
        )}
        {decision && (
          <section role="status" className={`result${decision.decision === "recusada" ? " bad" : ""}`} style={{ marginTop: "1.5rem" }} aria-labelledby="res">
            <h2 id="res">{decision.decision === "aceita" ? "Aceite registrado, obrigado" : "Resposta registrada"}</h2>
            {decision.decision === "aceita" ? (
              <>
                <p style={{ margin: 0 }}>{decision.name} aceitou esta proposta em {dateTime(decision.at)} pelo valor de <strong>{money(decision.totalCents, cur)}</strong>. {content.issuer.name} já foi avisado.</p>
                <p className="hash" style={{ margin: ".75rem 0 0" }}>Hash do documento (SHA-256): {decision.docHash}</p>
                <p style={{ margin: ".75rem 0 0" }}><a className="btn" href={`/api/public/${token}/pdf`}>Baixar o PDF com o carimbo do aceite</a></p>
              </>
            ) : (
              <p style={{ margin: 0 }}>Registramos que a proposta foi recusada. Se mudar de ideia, fale com {content.issuer.name}: {content.issuer.email}.</p>
            )}
          </section>
        )}

        {content.intro && (
          <section data-section="resumo" aria-labelledby="s-resumo">
            <h2 id="s-resumo">Resumo</h2>
            <p className="lead">{content.intro}</p>
          </section>
        )}

        <section data-section="escopo" aria-labelledby="s-escopo">
          <h2 id="s-escopo">Escopo e valores</h2>
          <table className="lines">
            <caption className="sr">Itens incluídos</caption>
            <thead><tr><th scope="col">Item</th><th scope="col" className="num">Qtd</th><th scope="col" className="num">Unitário</th><th scope="col" className="num">Subtotal</th></tr></thead>
            <tbody>
              {required.map((i) => (
                <tr key={i.id}>
                  <td><strong>{i.description}</strong>{i.details && <span className="sub">{i.details}</span>}</td>
                  <td className="num">{i.quantity}</td><td className="num">{money(toCents(i.unitPrice), cur)}</td><td className="num">{money(line(i), cur)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {optionals.length > 0 && (
          <section data-section="opcionais" aria-labelledby="s-opc">
            <h2 id="s-opc">Opcionais</h2>
            <p className="muted" style={{ marginTop: 0 }}>{locked ? "Opcionais incluídos nesta resposta estão marcados." : "Marque o que quiser incluir. O total recalcula na hora e vale no aceite."}</p>
            <table className="lines optrow">
              <caption className="sr">Itens opcionais</caption>
              <thead><tr><th scope="col">Incluir</th><th scope="col" className="num">Subtotal</th></tr></thead>
              <tbody>
                {optionals.map((i) => {
                  const on = selected.has(i.id!);
                  return (
                    <tr key={i.id}>
                      <td>
                        <label>
                          <input type="checkbox" checked={on} disabled={locked} onChange={() => toggle(i.id!)} />
                          <span><strong>{i.description}</strong>{i.details && <span className="sub">{i.details}</span>}<span className="sub">{i.quantity} × {money(toCents(i.unitPrice), cur)}</span></span>
                        </label>
                      </td>
                      <td className={`num${on ? "" : " off"}`}>{on ? "+ " : ""}{money(line(i), cur)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}

        <section data-section="prazo" aria-labelledby="s-prazo">
          <h2 id="s-prazo">Prazo</h2>
          <p style={{ margin: 0 }}>{content.deadline}</p>
        </section>

        <section data-section="condicoes" aria-labelledby="s-cond">
          <h2 id="s-cond">Condições</h2>
          {content.terms.length > 0 ? <ul style={{ margin: 0, paddingLeft: "1.2rem" }}>{content.terms.map((t) => <li key={t}>{t}</li>)}</ul> : <p className="muted" style={{ margin: 0 }}>Sem condições adicionais.</p>}
          <div className="totalbar">
            <span>{decision?.decision === "aceita" ? "Total aceito" : "Total"}</span>
            <span className="big" aria-live="polite">{money(finalTotal, cur)}</span>
          </div>
          {content.downPaymentPercent > 0 && (
            <p className="muted" style={{ margin: ".5rem 0 0", textAlign: "right" }}>
              Entrada de {content.downPaymentPercent}%: {money(decision?.decision === "aceita" ? computeTotals(effectiveItems(content.items, selected), content.downPaymentPercent).downPaymentCents : chosen.downPaymentCents, cur)} · saldo na entrega
            </p>
          )}
          {optionals.length > 0 && !locked && <p className="footnote" style={{ textAlign: "right" }}>Sem opcionais: {money(reqTotals.totalCents, cur)}</p>}
        </section>

        {open && !decision && (
          <section data-section="aceite" aria-labelledby="s-aceite" id="aceite">
            <h2 id="s-aceite">Aceitar a proposta</h2>
            <form onSubmit={accept} noValidate className="stack" style={{ maxWidth: "30rem" }}>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="field">
                <label htmlFor="a-name">Seu nome completo</label>
                <input id="a-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? "a-name-e" : undefined} />
                {errors.name && <p className="err" id="a-name-e">{errors.name}</p>}
              </div>
              <div className="field">
                <label htmlFor="a-email">E-mail para o comprovante (opcional)</label>
                <input id="a-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={errors.email ? true : undefined} aria-describedby={errors.email ? "a-email-e" : undefined} />
                {errors.email && <p className="err" id="a-email-e">{errors.email}</p>}
              </div>
              <div className="field">
                <label className="check" style={{ alignItems: "flex-start" }}>
                  <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} aria-invalid={errors.confirm ? true : undefined} />
                  <span>Li a proposta e aceito escopo, condições e o total de {money(chosen.totalCents, cur)}.</span>
                </label>
                {errors.confirm && <p className="err">{errors.confirm}</p>}
              </div>
              <p className="footnote" style={{ margin: 0 }}>Aceite eletrônico simples (não é assinatura ICP-Brasil). Registramos nome, data, o hash deste documento e o IP truncado, para quem enviou e para você terem a mesma prova.</p>
              <div className="row">
                <button type="submit" className="btn primary" disabled={busy !== null} aria-busy={busy === "accept"}>{busy === "accept" ? "Registrando…" : "Aceitar proposta"}</button>
                <button type="button" className="btn" onClick={() => setDeclining((d) => !d)} aria-expanded={declining}>Recusar</button>
                <a className="btn quiet" href={`/api/public/${token}/pdf`}>Baixar PDF</a>
              </div>
              {declining && (
                <div className="panel stack" role="group" aria-label="Recusar proposta">
                  <div className="field">
                    <label htmlFor="d-reason">Quer contar o motivo? (opcional)</label>
                    <textarea id="d-reason" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
                  </div>
                  <div className="row"><button type="button" className="btn danger" disabled={busy !== null} onClick={decline}>{busy === "decline" ? "Enviando…" : "Confirmar recusa"}</button></div>
                </div>
              )}
            </form>
          </section>
        )}

        <p className="footnote" style={{ padding: "1.5rem 0 5rem" }}>
          Ao abrir esta página medimos, sem cookie, quantos segundos cada seção ficou na tela. Guardamos só o IP truncado e um hash diário; navegadores com “Não rastrear” ligado são respeitados.<br />
          Gerada por Proposta que fecha · <a href="https://edsondev.com.br">edsondev.com.br</a>
        </p>
      </main>

      {open && !decision && (
        <div className="pub-bar">
          <div className="pub">
            <span><span className="sub" style={{ display: "inline" }}>Total </span><span className="tot">{money(chosen.totalCents, cur)}</span></span>
            <a className="btn primary" href="#aceite">Ir para o aceite</a>
          </div>
        </div>
      )}
    </>
  );
}

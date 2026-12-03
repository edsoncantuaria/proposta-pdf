"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { buildPdf } from "./PdfPreview";
import { api, ApiError } from "@/lib/client";
import { errMessage, tr } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";
import type { DocProps } from "@/lib/pdf/ProposalDocument";
import type { Locale } from "@/lib/types";

export function PublicActions({ token, locale, canRespond, doc }: { token: string; locale: Locale; canRespond: boolean; doc: DocProps }) {
  const t = tr(locale);
  const router = useRouter();
  const x = tx(locale);
  const [name, setName] = useState("");
  const [docId, setDocId] = useState("");
  const [challenge, setChallenge] = useState<{ id: string; email: string } | null>(null);
  const [code, setCode] = useState("");
  const [consent, setConsent] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [cAuthor, setCAuthor] = useState("");
  const [cBody, setCBody] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<unknown>, ok?: string) {
    setBusy(true); setErr(""); setMsg("");
    try { await fn(); if (ok) setMsg(ok); router.refresh(); }
    catch (e) { setErr(errMessage(locale, e instanceof ApiError ? e.code : "internal")); }
    finally { setBusy(false); }
  }
  async function download() {
    const b = await buildPdf(doc);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = `${doc.data.title.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  return (
    <div className="stack">
      <div className="row"><button className="btn" onClick={download}><Download aria-hidden="true" />{t.downloadPdf}</button></div>
      <div aria-live="polite">{err && <p className="err" role="alert">{err}</p>}{msg && <p className="ok-msg">{msg}</p>}</div>

      {canRespond && (
        <>
          <section className="card card-xl stack" aria-labelledby="acc">
            <h2 id="acc">{x.sign_title}</h2>
            <p className="muted">{x.sign_intro}</p>
            {!challenge ? (
              <form className="stack" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await api<{ challengeId: string; emailMasked: string }>(`/api/p/${token}/code`, "POST", { name, document: docId }); setChallenge({ id: r.challengeId, email: r.emailMasked }); }); }}>
                <div className="f"><label htmlFor="fn">{x.sign_name}</label><input id="fn" className="in" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required minLength={5} maxLength={120} /></div>
                <div className="f"><label htmlFor="fd">{x.sign_doc}</label><input id="fd" className="in num" inputMode="numeric" value={docId} onChange={(e) => setDocId(e.target.value)} autoComplete="off" required maxLength={20} /></div>
                <div className="row">
                  <button className="btn btn-primary" disabled={busy || name.trim().length < 5 || docId.replace(/\D/g, "").length < 11}>{x.sign_send}</button>
                  <button type="button" className="btn" onClick={() => setDeclining((v) => !v)} aria-expanded={declining}>{t.decline}</button>
                </div>
              </form>
            ) : (
              <form className="stack" onSubmit={(e) => { e.preventDefault(); run(() => api(`/api/p/${token}/accept`, "POST", { challengeId: challenge.id, code, consent })); }}>
                <p className="ok-msg" role="status">{x.sign_sent(challenge.email)}</p>
                <div className="f"><label htmlFor="fc">{x.sign_code}</label><input id="fc" className="in num" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} required maxLength={6} /></div>
                <label className="row" style={{ gap: 10, alignItems: "flex-start", flexWrap: "nowrap" }}><input id="fcons" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 4 }} /><span>{x.sign_consent}</span></label>
                <div className="row">
                  <button className="btn btn-primary" disabled={busy || code.length !== 6 || !consent}>{x.sign_confirm}</button>
                  <button type="button" className="btn btn-ghost" onClick={() => { setChallenge(null); setCode(""); setConsent(false); }}>{x.sign_resend}</button>
                </div>
              </form>
            )}
            {declining && (
              <form className="stack" onSubmit={(e) => { e.preventDefault(); run(() => api(`/api/p/${token}/decline`, "POST", { reason })); }}>
                <div className="f"><label htmlFor="rs">{t.declineReason}</label><textarea id="rs" className="in" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} /></div>
                <div className="row"><button className="btn btn-danger" disabled={busy}>{t.confirmDecline}</button></div>
              </form>
            )}
          </section>

          <section className="card stack" aria-labelledby="cm">
            <h2 id="cm">{t.commentTitle}</h2>
            <form className="stack" onSubmit={(e) => { e.preventDefault(); run(async () => { await api(`/api/p/${token}/comment`, "POST", { author: cAuthor, body: cBody }); setCBody(""); }, t.commentSent); }}>
              <div className="f"><label htmlFor="ca">{t.fullName}</label><input id="ca" className="in" value={cAuthor} onChange={(e) => setCAuthor(e.target.value)} required maxLength={120} /></div>
              <div className="f"><label htmlFor="cb">{t.yourComment}</label><textarea id="cb" className="in" value={cBody} onChange={(e) => setCBody(e.target.value)} required maxLength={2000} /></div>
              <div className="row"><button className="btn" disabled={busy || !cBody.trim() || cAuthor.trim().length < 2}>{t.sendComment}</button></div>
            </form>
          </section>
        </>
      )}
    </div>
  );
}

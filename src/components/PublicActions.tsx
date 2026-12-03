"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { buildPdf } from "./PdfPreview";
import { api, ApiError } from "@/lib/client";
import { errMessage, tr } from "@/lib/i18n";
import type { DocProps } from "@/lib/pdf/ProposalDocument";
import type { Locale } from "@/lib/types";

export function PublicActions({ token, locale, canRespond, doc }: { token: string; locale: Locale; canRespond: boolean; doc: DocProps }) {
  const t = tr(locale);
  const router = useRouter();
  const [name, setName] = useState("");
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
            <h2 id="acc">{t.acceptTitle}</h2>
            <p className="muted">{t.acceptHelp}</p>
            <form className="stack" onSubmit={(e) => { e.preventDefault(); run(() => api(`/api/p/${token}/accept`, "POST", { name })); }}>
              <div className="f"><label htmlFor="fn">{t.fullName}</label><input id="fn" className="in" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required minLength={2} maxLength={120} /></div>
              <div className="row">
                <button className="btn btn-primary" disabled={busy || name.trim().length < 2}>{t.accept}</button>
                <button type="button" className="btn" onClick={() => setDeclining((v) => !v)} aria-expanded={declining}>{t.decline}</button>
              </div>
              <p className="hint">{t.acceptNote}</p>
            </form>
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

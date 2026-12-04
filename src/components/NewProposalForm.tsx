"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/client";
import { errMessage, tr } from "@/lib/i18n";
import { tu } from "@/lib/i18n-ui";
import type { Locale } from "@/lib/types";

export function NewProposalForm({ locale, templates, clients, initialTemplate }: { locale: Locale; templates: { id: string; name: string }[]; clients: { id: string; name: string }[]; initialTemplate?: string }) {
  const t = tr(locale);
  const u = tu(locale);
  const router = useRouter();
  const [tpl, setTpl] = useState(initialTemplate ?? templates[0]?.id ?? "");
  const [clientId, setClientId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const p = await api<{ id: string }>("/api/proposals", "POST", { templateId: tpl || undefined, clientId: clientId || null });
      router.push(`/propostas/${p.id}`);
    } catch (err) {
      setError(errMessage(locale, err instanceof ApiError ? err.code : "internal"));
      setBusy(false);
    }
  }
  return (
    <form className="card card-xl stack" onSubmit={submit} style={{ maxWidth: 820 }}>
      <div className="f">
        <label htmlFor="tpl">{t.fromTemplate}</label>
        <select id="tpl" className="in" value={tpl} onChange={(e) => setTpl(e.target.value)}>
          {templates.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          <option value="">{t.blank}</option>
        </select>
        <span className="hint">{u.templateHint}</span>
      </div>
      <div className="f">
        <label htmlFor="cl">{t.chooseClient}</label>
        <select id="cl" className="in" value={clientId} onChange={(e) => setClientId(e.target.value)}>
          <option value="">{t.noClient}</option>
          {clients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </div>
      {error && <p className="err" role="alert">{error}</p>}
      <button className="btn btn-primary" style={{ justifySelf: "start", minWidth: 200 }} disabled={busy}>{t.createProposal}</button>
    </form>
  );
}

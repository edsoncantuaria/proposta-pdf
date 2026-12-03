"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { tr } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

export type AttentionRow = { key: string; proposalId: string; title: string; client: string; reason: "seen_no_reply" | "expires_soon" | "stale_draft"; days: number; message: string };

export function AttentionList({ rows, locale }: { rows: AttentionRow[]; locale: Locale }) {
  const t = tr(locale);
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [texts, setTexts] = useState<Record<string, string>>(() => Object.fromEntries(rows.map((r) => [r.key, r.message])));
  const [copied, setCopied] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const label = (r: AttentionRow) => (r.reason === "seen_no_reply" ? t.attn_seen_no_reply(r.days) : r.reason === "expires_soon" ? t.attn_expires_soon(r.days) : t.attn_stale_draft(r.days));

  async function extend(r: AttentionRow) {
    setBusy(r.key);
    try { await api(`/api/proposals/${r.proposalId}/extend`, "POST", {}); router.refresh(); } finally { setBusy(null); }
  }
  async function copy(r: AttentionRow) {
    await navigator.clipboard?.writeText(texts[r.key]).catch(() => {});
    setCopied(r.key);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <ul className="stack" style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {rows.map((r) => (
        <li key={r.key} className="stack" style={{ gap: 8 }}>
          <div className="attn">
            <span><b>{r.client || r.title}</b>: {label(r)}</span>
            <span className="row">
              {r.reason === "seen_no_reply" && <button className="btn btn-sm" onClick={() => setOpen(open === r.key ? null : r.key)} aria-expanded={open === r.key}>{t.remindClient}</button>}
              {r.reason === "expires_soon" && <button className="btn btn-sm" onClick={() => extend(r)} disabled={busy === r.key}>{t.extendValidity}</button>}
              <Link className="btn btn-sm btn-ghost" href={`/propostas/${r.proposalId}`}>{t.openProposal}</Link>
            </span>
          </div>
          {open === r.key && (
            <div className="card stack" style={{ gap: 8 }}>
              <label className="lbl" htmlFor={`m-${r.key}`}>{t.followUp}</label>
              <textarea id={`m-${r.key}`} className="in" value={texts[r.key]} onChange={(e) => setTexts({ ...texts, [r.key]: e.target.value })} />
              <p className="hint">{t.followUpHelp}</p>
              <div className="row"><button className="btn btn-primary btn-sm" onClick={() => copy(r)}>{copied === r.key ? t.copied : t.copy}</button></div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

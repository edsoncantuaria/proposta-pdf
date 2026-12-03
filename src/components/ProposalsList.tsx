"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { FileText, Plus } from "lucide-react";
import { StatusPill } from "./StatusPill";
import { dateFmt, statusLabel, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { STATUSES, type Status } from "@/lib/status";
import type { ListItem } from "@/lib/service/proposals";
import type { Locale } from "@/lib/types";

export function ProposalsList({ items, locale }: { items: ListItem[]; locale: Locale }) {
  const t = tr(locale);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [q, setQ] = useState("");
  const counts = useMemo(() => { const c: Record<string, number> = {}; for (const i of items) c[i.status] = (c[i.status] ?? 0) + 1; return c; }, [items]);
  const shown = items.filter((i) => (filter === "all" || i.status === filter) && (!q || `${i.title} ${i.clientName}`.toLowerCase().includes(q.toLowerCase())));

  if (items.length === 0) {
    return (
      <div className="empty">
        <span className="ibox"><FileText aria-hidden="true" /></span>
        <h2>{t.noProposals}</h2>
        <p className="muted" style={{ maxWidth: 420 }}>{t.noProposalsBody}</p>
        <Link href="/propostas/nova" className="btn btn-primary"><Plus aria-hidden="true" />{t.newProposal}</Link>
      </div>
    );
  }
  return (
    <div className="stack">
      <div className="tabs" role="group" aria-label="Status">
        <button className="tab" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>{t.all} {items.length}</button>
        {STATUSES.filter((s) => counts[s]).map((s) => (
          <button key={s} className="tab" aria-pressed={filter === s} onClick={() => setFilter(s)}>{statusLabel(locale, s)} {counts[s]}</button>
        ))}
      </div>
      <div className="f">
        <label className="sr" htmlFor="q">{t.searchProposals}</label>
        <input id="q" type="search" className="in" placeholder={t.searchProposals} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {shown.length === 0 ? <p className="muted">{t.noMatch}</p> : (
        <div className="list">
          {shown.map((i) => (
            <Link key={i.id} href={`/propostas/${i.id}`} className="item">
              <span>
                <span className="t">{i.title}</span>
                <span className="s" style={{ display: "block" }}>{i.clientName || "—"} · #{i.number} · {t.version} {i.version}{i.expiresAt ? ` · ${t.validUntil} ${dateFmt(locale, i.expiresAt)}` : ""}</span>
              </span>
              <span className="r"><b className="num">{formatMoney(i.totalCents, locale)}</b><StatusPill status={i.status} locale={locale} /></span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

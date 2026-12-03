import Link from "next/link";
import { Plus, Sparkles } from "lucide-react";
import { AttentionList, type AttentionRow } from "@/components/AttentionList";
import { getDb } from "@/lib/db";
import { followUpMessage } from "@/lib/followup";
import { requireSession, serverBase } from "@/lib/http";
import { tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { defaultCurrency } from "@/lib/types";
import { results, today } from "@/lib/service/insights";
import { getProposal } from "@/lib/service/proposals";

export async function generateMetadata() {
  return { title: tr((await requireSession()).locale).todayTitle };
}

export default async function Today() {
  const s = await requireSession();
  const t = tr(s.locale);
  const db = getDb();
  const h = today(db, s.workspaceId);
  const r = results(db, s.workspaceId);
  const base = await serverBase();
  const rows: AttentionRow[] = h.attention.map((a) => {
    const p = getProposal(db, s.workspaceId, a.proposalId);
    const link = p.latest.token ? `${base}/p/${p.latest.token}` : "";
    return {
      key: `${a.proposalId}:${a.reason}`, proposalId: a.proposalId, title: a.title, client: a.client, reason: a.reason, days: a.days,
      message: followUpMessage({ locale: p.latest.data.lang, client: a.client, title: a.title, totalCents: p.latest.totalCents, expiresAt: p.latest.expiresAt, link }),
    };
  });

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-head">
        <h1>{t.todayTitle}</h1>
        <Link href="/propostas/nova" className="btn btn-primary"><Plus aria-hidden="true" />{t.newProposal}</Link>
      </div>

      {h.total === 0 ? (
        <div className="card card-xl row" style={{ gap: 20 }}>
          <span className="ibox"><Sparkles aria-hidden="true" /></span>
          <div className="stack" style={{ gap: 6, flex: 1, minWidth: 220 }}>
            <h2>{t.firstStepsTitle}</h2>
            <p className="muted">{t.firstStepsBody}</p>
          </div>
          <Link href="/propostas/nova" className="btn btn-primary">{t.createProposal}</Link>
        </div>
      ) : (
        <div className="kpis">
          <div className="card card-xl stack" style={{ gap: 6 }}>
            <span className="lbl muted">{t.waiting}</span>
            {h.waiting.length === 0 ? <span className="big num">{formatMoney(0, s.locale, defaultCurrency(s.locale))}</span> : h.waiting.map((w) => <span key={w.currency} className="big num">{formatMoney(w.cents, s.locale, w.currency)}</span>)}
            <span className="muted">{t.waitingIn(h.waitingCount)}</span>
          </div>
          <div className="stack" style={{ gap: 4, alignContent: "center", padding: "0 8px" }}>
            <span className="lbl muted">{t.last90}</span>
            {r.sent > 0 ? <Link href="/resultados" className="t" style={{ fontSize: 20, fontWeight: 800, textDecoration: "none", color: "inherit" }}>{t.ofSent(r.accepted, r.sent)}</Link> : <span className="muted">{t.thenWhat}</span>}
          </div>
        </div>
      )}

      {h.total > 0 && (
        <section className="stack" aria-labelledby="attn-h">
          <h2 id="attn-h">{t.needsAttention}</h2>
          {rows.length === 0 ? <p className="muted">{t.nothingToday}</p> : <AttentionList rows={rows} locale={s.locale} />}
        </section>
      )}
    </div>
  );
}

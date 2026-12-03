import Link from "next/link";
import { FileText, Plus, Search } from "lucide-react";
import { Pager } from "./Pager";
import { StatusPill } from "./StatusPill";
import { dateFmt, statusLabel, tr } from "@/lib/i18n";
import { tu } from "@/lib/i18n-ui";
import { formatMoney } from "@/lib/money";
import { STATUSES } from "@/lib/status";
import type { ListItem } from "@/lib/service/proposals";
import type { Locale } from "@/lib/types";

export function ProposalsList({ items, counts, total, page, q, status, locale }: { items: ListItem[]; counts: Record<string, number>; total: number; page: number; q: string; status: string; locale: Locale }) {
  const t = tr(locale);
  const u = tu(locale);
  const all = Object.values(counts).reduce((a, b) => a + b, 0);
  const tab = (s: string) => `/propostas${[q && `q=${encodeURIComponent(q)}`, s && `status=${s}`].filter(Boolean).length ? `?${[q && `q=${encodeURIComponent(q)}`, s && `status=${s}`].filter(Boolean).join("&")}` : ""}`;

  if (all === 0) {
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
        <Link className="tab" aria-current={!status ? "true" : undefined} href={tab("")}>{t.all} {all}</Link>
        {STATUSES.filter((s) => counts[s]).map((s) => (
          <Link key={s} className="tab" aria-current={status === s ? "true" : undefined} href={tab(s)}>{statusLabel(locale, s)} {counts[s]}</Link>
        ))}
      </div>
      <form className="toolbar" action="/propostas" role="search">
        {status && <input type="hidden" name="status" value={status} />}
        <div className="f grow"><label className="sr" htmlFor="q">{t.searchProposals}</label><input id="q" name="q" type="search" className="in" placeholder={t.searchProposals} defaultValue={q} maxLength={80} /></div>
        <button className="btn"><Search aria-hidden="true" />{u.search}</button>
        {(q || status) && <Link className="btn btn-ghost" href="/propostas">{u.clear}</Link>}
      </form>
      {items.length === 0 ? <p className="muted">{u.noMatch}</p> : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th scope="col">{t.proposalsTitle}</th><th scope="col">{u.colClient}</th><th scope="col">{u.colStatus}</th><th scope="col">{t.validUntil}</th><th scope="col" className="n">{u.colTotal}</th></tr></thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td><Link className="rowlink" href={`/propostas/${i.id}`}>{i.title || "—"}</Link><div className="hint">#{i.number} · {t.version} {i.version} · {u.colUpdated} {dateFmt(locale, i.updatedAt)}</div></td>
                  <td>{i.clientName || "—"}</td>
                  <td><StatusPill status={i.status} locale={locale} /></td>
                  <td className="num">{i.expiresAt ? dateFmt(locale, i.expiresAt) : "—"}</td>
                  <td className="n"><b>{formatMoney(i.totalCents, locale, i.currency)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager base="/propostas" params={{ q, status }} page={page} total={total} labels={{ prev: u.prev, next: u.next, of: u.of }} />
    </div>
  );
}

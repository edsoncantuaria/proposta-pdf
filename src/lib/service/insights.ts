import type { Db } from "@/lib/db";
import { addDays, nowIso } from "@/lib/clock";
import { calculateData } from "@/lib/money";
import type { StoredData } from "@/lib/types";
import { expireDue, listProposals, type ListItem } from "./proposals";

export type Attention = { proposalId: string; number: number; title: string; client: string; reason: "seen_no_reply" | "expires_soon" | "stale_draft"; days: number };

const DAY = 86_400_000;
const daysBetween = (a: string, b: string) => Math.floor((new Date(a).getTime() - new Date(b).getTime()) / DAY);

export function today(db: Db, ws: string) {
  expireDue(db, ws);
  const all = listProposals(db, ws);
  const at = nowIso();
  const open = all.filter((p) => p.status === "enviada" || p.status === "vista");
  const attention: Attention[] = [];
  for (const p of all) {
    const base = { proposalId: p.id, number: p.number, title: p.title, client: p.clientName };
    if (p.status === "vista" && p.viewedAt && daysBetween(at, p.viewedAt) >= 3) attention.push({ ...base, reason: "seen_no_reply", days: daysBetween(at, p.viewedAt) });
    if (open.includes(p) && p.expiresAt && new Date(p.expiresAt).getTime() - new Date(at).getTime() <= 2 * DAY) {
      attention.push({ ...base, reason: "expires_soon", days: Math.max(0, Math.ceil((new Date(p.expiresAt).getTime() - new Date(at).getTime()) / DAY)) });
    }
    if (p.status === "rascunho" && daysBetween(at, p.updatedAt) >= 7) attention.push({ ...base, reason: "stale_draft", days: daysBetween(at, p.updatedAt) });
  }
  return {
    // somar real com dólar não faz sentido: um total por moeda
    waiting: [...open.reduce((m, p) => m.set(p.currency, { cents: (m.get(p.currency)?.cents ?? 0) + p.totalCents, count: (m.get(p.currency)?.count ?? 0) + 1 }), new Map<string, { cents: number; count: number }>())]
      .map(([currency, v]) => ({ currency, ...v })).sort((a, b) => b.count - a.count),
    waitingCount: open.length,
    attention,
    counts: countByStatus(all),
    total: all.length,
  };
}

export const countByStatus = (all: ListItem[]) => {
  const c: Record<string, number> = { rascunho: 0, enviada: 0, vista: 0, aceita: 0, recusada: 0, expirada: 0 };
  for (const p of all) c[p.status]++;
  return c;
};

export const MIN_SAMPLE = 5;

export function results(db: Db, ws: string, days = 90) {
  expireDue(db, ws);
  const since = addDays(nowIso(), -days);
  const rows = listProposals(db, ws).filter((p) => p.sentAt && p.sentAt >= since);
  const n = rows.length;
  const accepted = rows.filter((p) => p.status === "aceita");
  const declined = rows.filter((p) => p.status === "recusada");
  const responded = db
    .prepare(
      `SELECT v.sent_at, v.responded_at FROM versions v JOIN proposals p ON p.id=v.proposal_id
       WHERE p.workspace_id=? AND v.sent_at >= ? AND v.responded_at IS NOT NULL`,
    )
    .all(ws, since) as { sent_at: string; responded_at: string }[];
  const avgResponseDays = responded.length ? responded.reduce((s, r) => s + (new Date(r.responded_at).getTime() - new Date(r.sent_at).getTime()) / DAY, 0) / responded.length : null;
  return {
    days, sent: n, accepted: accepted.length, declined: declined.length,
    enough: n >= MIN_SAMPLE,
    rate: n >= MIN_SAMPLE ? accepted.length / n : null,
    avgAcceptedCents: accepted.length ? Math.round(accepted.reduce((s, p) => s + p.totalCents, 0) / accepted.length) : null,
    avgResponseDays, respondedCount: responded.length,
  };
}

export type Report = {
  currency: string;
  days: number; sent: number; viewed: number; accepted: number; declined: number; expired: number; open: number;
  openCents: number; wonCents: number; lostCents: number; rate: number | null; enough: boolean; avgTicketCents: number | null; avgResponseDays: number | null; respondedCount: number;
  byMonth: { month: string; sent: number; accepted: number; wonCents: number }[];
  byClient: { client: string; sent: number; accepted: number; wonCents: number; openCents: number }[];
  topItems: { name: string; times: number; cents: number }[];
  reasons: { reason: string; times: number }[];
};

/** Relatório do período (days = 0 → tudo). Considera a última versão de cada proposta enviada no período. */
export function report(db: Db, ws: string, days: number, currency = "BRL"): Report {
  expireDue(db, ws);
  const since = days > 0 ? addDays(nowIso(), -days) : "";
  const all = db.prepare(
    `SELECT v.status, v.total_cents, v.sent_at, v.viewed_at, v.responded_at, v.decline_reason, v.data, COALESCE(c.name, '') AS client
     FROM proposals p JOIN versions v ON v.proposal_id = p.id AND v.version = (SELECT max(version) FROM versions WHERE proposal_id = p.id)
     LEFT JOIN clients c ON c.id = p.client_id
     WHERE p.workspace_id = ? AND v.sent_at IS NOT NULL AND v.sent_at >= ?`,
    ).all(ws, since) as { status: string; total_cents: number; sent_at: string; viewed_at: string | null; responded_at: string | null; decline_reason: string | null; data: string; client: string }[];

  const rows = all.filter((x) => (((JSON.parse(x.data) as StoredData).currency) ?? "BRL") === currency);
  const r: Report = { currency, days, sent: rows.length, viewed: 0, accepted: 0, declined: 0, expired: 0, open: 0, openCents: 0, wonCents: 0, lostCents: 0, rate: null, enough: rows.length >= MIN_SAMPLE, avgTicketCents: null, avgResponseDays: null, respondedCount: 0, byMonth: [], byClient: [], topItems: [], reasons: [] };
  const months = new Map<string, { sent: number; accepted: number; wonCents: number }>();
  const clients = new Map<string, { sent: number; accepted: number; wonCents: number; openCents: number }>();
  const items = new Map<string, { times: number; cents: number }>();
  const reasons = new Map<string, number>();
  let respSum = 0;
  for (const x of rows) {
    if (x.viewed_at || x.status === "aceita" || x.status === "recusada") r.viewed++;
    const m = months.get(x.sent_at.slice(0, 7)) ?? { sent: 0, accepted: 0, wonCents: 0 };
    m.sent++;
    const c = clients.get(x.client || "—") ?? { sent: 0, accepted: 0, wonCents: 0, openCents: 0 };
    c.sent++;
    if (x.status === "aceita") {
      r.accepted++; r.wonCents += x.total_cents; m.accepted++; m.wonCents += x.total_cents; c.accepted++; c.wonCents += x.total_cents;
      const d = JSON.parse(x.data) as StoredData;
      const calc = calculateData(d);
      d.items.forEach((it, i) => {
        if (it.optional) return;
        const e = items.get(it.name) ?? { times: 0, cents: 0 };
        e.times++; e.cents += calc.lines[i]?.totalCents ?? 0; items.set(it.name, e);
      });
    } else if (x.status === "recusada") {
      r.declined++; r.lostCents += x.total_cents;
      const why = (x.decline_reason ?? "").trim();
      if (why) reasons.set(why, (reasons.get(why) ?? 0) + 1);
    } else if (x.status === "expirada") { r.expired++; r.lostCents += x.total_cents; }
    else if (x.status === "enviada" || x.status === "vista") { r.open++; r.openCents += x.total_cents; c.openCents += x.total_cents; }
    if (x.responded_at) { r.respondedCount++; respSum += (new Date(x.responded_at).getTime() - new Date(x.sent_at).getTime()) / DAY; }
    months.set(x.sent_at.slice(0, 7), m); clients.set(x.client || "—", c);
  }
  r.rate = r.enough ? r.accepted / r.sent : null;
  r.avgTicketCents = r.accepted ? Math.round(r.wonCents / r.accepted) : null;
  r.avgResponseDays = r.respondedCount ? respSum / r.respondedCount : null;
  r.byMonth = [...months].map(([month, v]) => ({ month, ...v })).sort((a, b) => a.month.localeCompare(b.month)).slice(-12);
  r.byClient = [...clients].map(([client, v]) => ({ client, ...v })).sort((a, b) => b.wonCents - a.wonCents || b.sent - a.sent).slice(0, 10);
  r.topItems = [...items].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.cents - a.cents).slice(0, 8);
  r.reasons = [...reasons].map(([reason, times]) => ({ reason, times })).sort((a, b) => b.times - a.times).slice(0, 8);
  return r;
}

/** Moedas em uso nas propostas enviadas (para o seletor do relatório). */
export function sentCurrencies(db: Db, ws: string): string[] {
  const rows = db.prepare("SELECT DISTINCT COALESCE(json_extract(v.data,'$.currency'),'BRL') AS c FROM versions v JOIN proposals p ON p.id=v.proposal_id WHERE p.workspace_id=? AND v.sent_at IS NOT NULL").all(ws) as { c: string }[];
  return rows.map((r) => r.c);
}

export function reportCsv(r: Report): string {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const money = (c: number) => (c / 100).toFixed(2);
  const out: string[] = [];
  out.push(`section;key;sent;accepted;value_${r.currency}`);
  out.push(["summary", "period_days", r.sent, r.accepted, money(r.wonCents)].map(esc).join(";"));
  for (const m of r.byMonth) out.push(["month", m.month, m.sent, m.accepted, money(m.wonCents)].map(esc).join(";"));
  for (const c of r.byClient) out.push(["client", c.client, c.sent, c.accepted, money(c.wonCents)].map(esc).join(";"));
  for (const i of r.topItems) out.push(["item", i.name, i.times, i.times, money(i.cents)].map(esc).join(";"));
  return out.join("\n");
}

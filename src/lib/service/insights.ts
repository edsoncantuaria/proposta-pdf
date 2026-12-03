import type { Db } from "@/lib/db";
import { addDays, nowIso } from "@/lib/clock";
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
    waitingCents: open.reduce((s, p) => s + p.totalCents, 0),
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

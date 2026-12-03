import { all, get } from "./db";
import type { User } from "./auth";

export interface MetricsFilter {
  from?: string;
  to?: string;
  sellerId?: number;
}

export interface Metrics {
  funnel: { key: string; label: string; count: number }[];
  conversion: number;
  decided: number;
  wonCents: number;
  lostCents: number;
  openCents: number;
  avgDaysToView: number | null;
  avgDaysToDecision: number | null;
  byStatus: Record<string, number>;
  sections: { section: string; avgSeconds: number }[];
  bySeller: { seller: string; sent: number; won: number; wonCents: number }[];
  weekly: { week: string; sent: number; won: number }[];
}

const days = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 86_400_000;

/**
 * Funil por proposta criada no período. Conversão = aceitas ÷ enviadas (propostas que saíram do rascunho).
 * Vendedor só enxerga as próprias; dono vê tudo e pode filtrar por vendedor.
 */
export function computeMetrics(u: User, f: MetricsFilter = {}): Metrics {
  const w: string[] = [];
  const a: (string | number)[] = [];
  if (u.role !== "owner") (w.push("p.seller_id = ?"), a.push(u.id));
  else if (f.sellerId) (w.push("p.seller_id = ?"), a.push(f.sellerId));
  if (f.from) (w.push("p.created_at >= ?"), a.push(f.from));
  if (f.to) (w.push("p.created_at < ?"), a.push(`${f.to}T23:59:59.999Z`));
  const W = w.length ? `WHERE ${w.join(" AND ")}` : "";
  const rows = all<{ id: number; status: string; amount_cents: number; sent_at: string | null; first_viewed_at: string | null; closed_at: string | null; seller_id: number; seller: string }>(
    `SELECT p.id, p.status, p.amount_cents, p.sent_at, p.first_viewed_at, p.closed_at, p.seller_id, s.name AS seller FROM proposals p JOIN users s ON s.id = p.seller_id ${W}`,
    ...a,
  );
  const sent = rows.filter((r) => r.sent_at);
  const viewed = sent.filter((r) => r.first_viewed_at);
  const won = rows.filter((r) => r.status === "aceita");
  const lost = rows.filter((r) => r.status === "recusada");
  const decided = won.length + lost.length;
  const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

  const byStatus: Record<string, number> = {};
  for (const r of rows) byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;

  const sectionRows = all<{ section: string; ms: number; views: number }>(
    `SELECT s.section, SUM(s.ms) ms, COUNT(DISTINCT s.view_id) views FROM view_sections s JOIN views v ON v.id = s.view_id JOIN proposals p ON p.id = v.proposal_id ${W} GROUP BY s.section`,
    ...a,
  );

  const sellers = new Map<number, { seller: string; sent: number; won: number; wonCents: number }>();
  if (u.role === "owner")
    for (const r of sent) {
      const s = sellers.get(r.seller_id) ?? { seller: r.seller, sent: 0, won: 0, wonCents: 0 };
      s.sent++;
      if (r.status === "aceita") (s.won++, (s.wonCents += r.amount_cents));
      sellers.set(r.seller_id, s);
    }

  const weeks = new Map<string, { sent: number; won: number }>();
  const weekKey = (iso: string) => {
    const d = new Date(iso);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    return d.toISOString().slice(0, 10);
  };
  for (const r of sent) (weeks.get(weekKey(r.sent_at!)) ?? weeks.set(weekKey(r.sent_at!), { sent: 0, won: 0 }).get(weekKey(r.sent_at!))!).sent++;
  for (const r of won) if (r.closed_at) (weeks.get(weekKey(r.closed_at)) ?? weeks.set(weekKey(r.closed_at), { sent: 0, won: 0 }).get(weekKey(r.closed_at))!).won++;

  return {
    funnel: [
      { key: "criadas", label: "Criadas", count: rows.length },
      { key: "enviadas", label: "Enviadas", count: sent.length },
      { key: "vistas", label: "Vistas", count: viewed.length },
      { key: "decididas", label: "Respondidas", count: decided },
      { key: "aceitas", label: "Aceitas", count: won.length },
    ],
    conversion: sent.length ? won.length / sent.length : 0,
    decided,
    wonCents: won.reduce((s, r) => s + r.amount_cents, 0),
    lostCents: lost.reduce((s, r) => s + r.amount_cents, 0),
    openCents: rows.filter((r) => r.status === "enviada" || r.status === "vista").reduce((s, r) => s + r.amount_cents, 0),
    avgDaysToView: avg(viewed.map((r) => days(r.sent_at!, r.first_viewed_at!))),
    avgDaysToDecision: avg([...won, ...lost].filter((r) => r.sent_at && r.closed_at).map((r) => days(r.sent_at!, r.closed_at!))),
    byStatus,
    sections: sectionRows.map((s) => ({ section: s.section, avgSeconds: s.views ? s.ms / s.views / 1000 : 0 })),
    bySeller: [...sellers.values()].sort((x, y) => y.wonCents - x.wonCents),
    weekly: [...weeks.entries()].sort(([x], [y]) => x.localeCompare(y)).slice(-8).map(([week, v]) => ({ week, ...v })),
  };
}

export const hasAnyData = () => (get<{ c: number }>("SELECT COUNT(*) c FROM proposals")?.c ?? 0) > 0;

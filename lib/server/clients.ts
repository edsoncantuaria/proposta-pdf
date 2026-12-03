import { z } from "zod";
import { AppError, notFound, nowIso } from "./core";
import { audit, userActor } from "./audit";
import { all, get, run } from "./db";
import { like, paged, pageParams, type Paged } from "./page";
import type { User } from "./auth";

export interface Client {
  id: number;
  name: string;
  contact: string;
  email: string;
  phone: string;
  notes: string;
  created_by: number;
  archived: number;
  created_at: string;
}
export interface ClientRow extends Client {
  proposals: number;
  won_cents: number;
}

const schema = z.object({
  name: z.string().trim().min(1, "Informe o nome do cliente.").max(80),
  contact: z.string().trim().max(80).default(""),
  email: z.string().trim().max(120).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "E-mail inválido.").default(""),
  phone: z.string().trim().max(40).default(""),
  notes: z.string().trim().max(1000).default(""),
});

export function parseClient(raw: unknown) {
  const p = schema.safeParse(raw);
  if (!p.success) {
    const fields: Record<string, string> = {};
    for (const i of p.error.issues) fields[i.path.join(".")] ??= i.message;
    throw new AppError("invalid", 400, Object.values(fields)[0] ?? "Dados inválidos.", fields);
  }
  return p.data;
}

const scope = (u: User) => (u.role === "owner" ? { sql: "1=1", args: [] as number[] } : { sql: "c.created_by = ?", args: [u.id] });

export function listClients(u: User, f: { q?: string; archived?: boolean; page?: unknown; pageSize?: unknown }): Paged<ClientRow> {
  const p = pageParams(f, 15);
  const s = scope(u);
  const where = [s.sql, "c.archived = ?"];
  const args: (string | number)[] = [...s.args, f.archived ? 1 : 0];
  if (f.q) {
    where.push("(c.name LIKE ? ESCAPE '\\' OR c.contact LIKE ? ESCAPE '\\' OR c.email LIKE ? ESCAPE '\\')");
    args.push(like(f.q), like(f.q), like(f.q));
  }
  const w = where.join(" AND ");
  const total = get<{ c: number }>(`SELECT COUNT(*) c FROM clients c WHERE ${w}`, ...args)!.c;
  const items = all<ClientRow>(
    `SELECT c.*, (SELECT COUNT(*) FROM proposals p WHERE p.client_id = c.id) AS proposals,
       COALESCE((SELECT SUM(a.total_cents) FROM acceptances a JOIN proposals p ON p.id = a.proposal_id WHERE p.client_id = c.id AND a.decision = 'aceita'), 0) AS won_cents
     FROM clients c WHERE ${w} ORDER BY c.name COLLATE NOCASE LIMIT ? OFFSET ?`,
    ...args, p.pageSize, p.offset,
  );
  return paged(items, total, p);
}

export function getClient(u: User, id: number): Client {
  const c = get<Client>("SELECT * FROM clients WHERE id = ?", id);
  if (!c || (u.role !== "owner" && c.created_by !== u.id)) throw notFound("Cliente");
  return c;
}

export function createClient(u: User, raw: unknown): Client {
  const d = parseClient(raw);
  const id = Number(run("INSERT INTO clients (name, contact, email, phone, notes, created_by, created_at) VALUES (?,?,?,?,?,?,?)", d.name, d.contact, d.email, d.phone, d.notes, u.id, nowIso()).lastInsertRowid);
  audit(userActor(u), "client.create", "client", id, { name: d.name });
  return getClient(u, id);
}

export function updateClient(u: User, id: number, raw: unknown): Client {
  getClient(u, id);
  const d = parseClient(raw);
  run("UPDATE clients SET name = ?, contact = ?, email = ?, phone = ?, notes = ? WHERE id = ?", d.name, d.contact, d.email, d.phone, d.notes, id);
  audit(userActor(u), "client.update", "client", id, { name: d.name });
  return getClient(u, id);
}

export function setClientArchived(u: User, id: number, archived: boolean): Client {
  getClient(u, id);
  run("UPDATE clients SET archived = ? WHERE id = ?", archived ? 1 : 0, id);
  audit(userActor(u), archived ? "client.archive" : "client.restore", "client", id);
  return getClient(u, id);
}

import { all, get, run } from "./db";
import { nowIso, sha256 } from "./core";
import { like, paged, pageParams, type Paged } from "./page";

export interface Actor {
  type: "user" | "client" | "system";
  id?: number | null;
  label: string;
}
export const SYSTEM: Actor = { type: "system", label: "sistema" };
export const userActor = (u: { id: number; name: string }): Actor => ({ type: "user", id: u.id, label: u.name });

const GENESIS = "0".repeat(64);

export interface AuditRow {
  id: number;
  at: string;
  actor_type: Actor["type"];
  actor_id: number | null;
  actor_label: string;
  action: string;
  entity: string;
  entity_id: number | null;
  detail: string;
  prev_hash: string;
  hash: string;
}

const digest = (prev: string, r: Pick<AuditRow, "at" | "actor_type" | "actor_id" | "actor_label" | "action" | "entity" | "entity_id" | "detail">) =>
  sha256([prev, r.at, r.actor_type, r.actor_id ?? "", r.actor_label, r.action, r.entity, r.entity_id ?? "", r.detail].join("|"));

/** Trilha encadeada: cada linha inclui o hash da anterior, então apagar ou editar uma linha quebra a cadeia. */
export function audit(actor: Actor, action: string, entity: string, entityId: number | null, detail: Record<string, unknown> = {}) {
  const prev = get<{ hash: string }>("SELECT hash FROM audit_log ORDER BY id DESC LIMIT 1")?.hash ?? GENESIS;
  const row = { at: nowIso(), actor_type: actor.type, actor_id: actor.id ?? null, actor_label: actor.label, action, entity, entity_id: entityId, detail: JSON.stringify(detail) };
  run(
    "INSERT INTO audit_log (at, actor_type, actor_id, actor_label, action, entity, entity_id, detail, prev_hash, hash) VALUES (?,?,?,?,?,?,?,?,?,?)",
    row.at, row.actor_type, row.actor_id, row.actor_label, row.action, row.entity, row.entity_id, row.detail, prev, digest(prev, row),
  );
}

export function verifyAuditChain(): { ok: boolean; total: number; brokenAt?: number } {
  const rows = all<AuditRow>("SELECT * FROM audit_log ORDER BY id");
  let prev = GENESIS;
  for (const r of rows) {
    if (r.prev_hash !== prev || r.hash !== digest(prev, r)) return { ok: false, total: rows.length, brokenAt: r.id };
    prev = r.hash;
  }
  return { ok: true, total: rows.length };
}

export interface AuditFilter {
  q?: string;
  entity?: string;
  action?: string;
  page?: unknown;
  pageSize?: unknown;
}

export function listAudit(f: AuditFilter): Paged<AuditRow> {
  const p = pageParams(f, 25);
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (f.q) {
    where.push("(action LIKE ? ESCAPE '\\' OR actor_label LIKE ? ESCAPE '\\' OR detail LIKE ? ESCAPE '\\')");
    args.push(like(f.q), like(f.q), like(f.q));
  }
  if (f.entity) {
    where.push("entity = ?");
    args.push(f.entity);
  }
  if (f.action) {
    where.push("action = ?");
    args.push(f.action);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = get<{ c: number }>(`SELECT COUNT(*) c FROM audit_log ${w}`, ...args)!.c;
  const items = all<AuditRow>(`SELECT * FROM audit_log ${w} ORDER BY id DESC LIMIT ? OFFSET ?`, ...args, p.pageSize, p.offset);
  return paged(items, total, p);
}

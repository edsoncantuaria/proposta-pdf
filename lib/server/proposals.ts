import { randomBytes } from "node:crypto";
import { AppError, canonicalJson, notFound, nowIso, randomToken, sha256, todayIso } from "./core";
import { audit, userActor } from "./audit";
import { all, get, run, tx } from "./db";
import { like, paged, pageParams, type Paged } from "./page";
import { sendMail } from "./mailer";
import { getCompany } from "./settings";
import { templateContent } from "./catalog";
import type { User } from "./auth";
import { diffProposals, type VersionDiff } from "@/lib/diff";
import { addDays, computeTotals, effectiveItems, formatMoney, validateProposal, type Proposal } from "@/lib/proposal";

export const STATUSES = ["rascunho", "enviada", "vista", "aceita", "recusada", "expirada"] as const;
export type Status = (typeof STATUSES)[number];

export interface ProposalRow {
  id: number;
  number: string;
  client_id: number;
  seller_id: number;
  price_table_id: number | null;
  title: string;
  status: Status;
  current_version: number;
  sent_version: number | null;
  amount_cents: number;
  public_token: string;
  valid_until: string | null;
  follow_up: number;
  created_at: string;
  updated_at: string;
  sent_at: string | null;
  first_viewed_at: string | null;
  closed_at: string | null;
}
export interface ProposalListRow extends ProposalRow {
  client_name: string;
  seller_name: string;
  views: number;
}
export interface VersionRow {
  version: number;
  content_hash: string;
  note: string;
  locked: number;
  created_at: string;
  author: string;
}

/** Transições permitidas (a regra única; testada em tests/status.test.ts). */
export const TRANSITIONS: Record<Status, Status[]> = {
  rascunho: ["enviada"],
  enviada: ["vista", "aceita", "recusada", "expirada", "enviada"],
  vista: ["aceita", "recusada", "expirada", "enviada"],
  expirada: ["enviada"],
  aceita: [],
  recusada: [],
};
export const canTransition = (from: Status, to: Status) => TRANSITIONS[from].includes(to);

export function setStatus(row: ProposalRow, to: Status, extra: { closed?: boolean } = {}) {
  if (!canTransition(row.status, to)) throw new AppError("invalid_transition", 409, `Uma proposta ${row.status} não pode passar para ${to}.`);
  run("UPDATE proposals SET status = ?, updated_at = ?, closed_at = CASE WHEN ? THEN ? ELSE closed_at END WHERE id = ?", to, nowIso(), extra.closed ? 1 : 0, nowIso(), row.id);
}

const shortId = () => randomBytes(4).toString("hex");
export const contentHash = (c: Proposal) => sha256(canonicalJson(c));
export const requiredTotal = (c: Proposal) => computeTotals(effectiveItems(c.items, null), c.downPaymentPercent).totalCents;

// ---- acesso ----

export const canSee = (u: User, p: Pick<ProposalRow, "seller_id">) => u.role === "owner" || p.seller_id === u.id;

export function getRow(u: User, id: number): ProposalRow {
  const p = get<ProposalRow>("SELECT * FROM proposals WHERE id = ?", id);
  if (!p || !canSee(u, p)) throw notFound("Proposta");
  return p;
}

export function loadVersion(proposalId: number, version: number): Proposal {
  const v = get<{ content: string }>("SELECT content FROM proposal_versions WHERE proposal_id = ? AND version = ?", proposalId, version);
  if (!v) throw notFound("Versão");
  return JSON.parse(v.content) as Proposal;
}

function nextNumber(): string {
  const year = todayIso().slice(0, 4);
  const last = get<{ number: string }>("SELECT number FROM proposals WHERE number LIKE ? ORDER BY number DESC LIMIT 1", `${year}-%`)?.number;
  const seq = last ? Number(last.split("-")[1]) + 1 : 1;
  return `${year}-${String(seq).padStart(4, "0")}`;
}

const withIds = (c: Proposal): Proposal => {
  const seen = new Set<string>();
  return {
    ...c,
    items: c.items.map((i) => {
      let id = i.id;
      while (!id || seen.has(id)) id = shortId();
      seen.add(id);
      return { ...i, id };
    }),
  };
};

// ---- criação e edição ----

export interface CreateInput {
  clientId: number;
  templateId?: number | null;
  priceTableId?: number | null;
}

export function createProposal(u: User, input: CreateInput): ProposalRow {
  const client = get<{ id: number; name: string; contact: string; email: string; created_by: number; archived: number }>("SELECT * FROM clients WHERE id = ?", input.clientId);
  if (!client || (u.role !== "owner" && client.created_by !== u.id)) throw notFound("Cliente");
  if (client.archived) throw new AppError("client_archived", 409, "Este cliente está arquivado. Restaure-o para criar propostas.");
  const company = getCompany();
  const tpl = input.templateId ? templateContent(input.templateId) : null;
  const number = nextNumber();
  const base: Proposal = {
    number,
    issuedOn: todayIso(),
    validDays: tpl?.validDays ?? 15,
    palette: company.palette,
    currency: tpl?.currency ?? "BRL",
    issuer: { name: company.name, email: company.email, phone: company.phone, taxId: company.taxId },
    client: { name: client.name, contact: client.contact, email: client.email },
    title: tpl?.title ?? `Proposta para ${client.name}`,
    intro: tpl?.intro ?? "",
    items: tpl?.items ?? [{ description: "Serviço principal", details: "", quantity: 1, unitPrice: 0 }],
    deadline: tpl?.deadline ?? "A combinar",
    downPaymentPercent: tpl?.downPaymentPercent ?? 0,
    terms: tpl?.terms ?? [],
  };
  const check = validateProposal(withIds(base));
  if (!check.ok) throw new AppError("invalid", 400, "O modelo escolhido gera uma proposta inválida. Revise o modelo.", check.errors);
  return insertProposal(u, client.id, check.data, input.priceTableId ?? null, "proposal.create", { template: input.templateId ?? null });
}

function insertProposal(u: User, clientId: number, content: Proposal, priceTableId: number | null, action: string, detail: Record<string, unknown>): ProposalRow {
  return tx(() => {
    const c = withIds({ ...content, number: nextNumber() });
    const id = Number(
      run(
        `INSERT INTO proposals (number, client_id, seller_id, price_table_id, title, amount_cents, public_token, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        c.number, clientId, u.id, priceTableId, c.title, requiredTotal(c), randomToken(18), nowIso(), nowIso(),
      ).lastInsertRowid,
    );
    run("INSERT INTO proposal_versions (proposal_id, version, content, content_hash, created_by, created_at) VALUES (?,?,?,?,?,?)", id, 1, JSON.stringify(c), contentHash(c), u.id, nowIso());
    audit(userActor(u), action, "proposal", id, { number: c.number, ...detail });
    return get<ProposalRow>("SELECT * FROM proposals WHERE id = ?", id)!;
  });
}

export function duplicateProposal(u: User, id: number): ProposalRow {
  const row = getRow(u, id);
  const content = { ...loadVersion(id, row.current_version), issuedOn: todayIso() };
  return insertProposal(u, row.client_id, content, row.price_table_id, "proposal.duplicate", { from: row.number });
}

export interface SaveInput {
  content: unknown;
  note?: string;
  priceTableId?: number | null;
}

/** Edita o rascunho no lugar; se a versão atual já foi enviada, abre a versão seguinte. */
export function saveProposal(u: User, id: number, input: SaveInput): { row: ProposalRow; version: number; created: boolean } {
  return tx(() => {
    const row = getRow(u, id);
    if (row.status === "aceita" || row.status === "recusada")
      throw new AppError("closed", 409, "Esta proposta já foi encerrada pelo cliente. Duplique-a para negociar de novo.");
    const raw = (input.content ?? {}) as Proposal;
    const parsed = validateProposal(withIds({ ...raw, number: row.number }));
    if (!parsed.ok) throw new AppError("invalid", 400, "Corrija os campos indicados e salve de novo.", parsed.errors);
    const content = parsed.data;
    const cur = get<{ content_hash: string; locked: number }>("SELECT content_hash, locked FROM proposal_versions WHERE proposal_id = ? AND version = ?", id, row.current_version)!;
    const hash = contentHash(content);
    const priceTable = input.priceTableId === undefined ? row.price_table_id : input.priceTableId;
    if (hash === cur.content_hash && priceTable === row.price_table_id) return { row, version: row.current_version, created: false };

    let version = row.current_version;
    let created = false;
    const note = (input.note ?? "").slice(0, 200);
    if (cur.locked) {
      version += 1;
      created = true;
      run("INSERT INTO proposal_versions (proposal_id, version, content, content_hash, note, created_by, created_at) VALUES (?,?,?,?,?,?,?)", id, version, JSON.stringify(content), hash, note, u.id, nowIso());
    } else {
      run("UPDATE proposal_versions SET content = ?, content_hash = ?, note = CASE WHEN ? <> '' THEN ? ELSE note END WHERE proposal_id = ? AND version = ?", JSON.stringify(content), hash, note, note, id, version);
    }
    run("UPDATE proposals SET title = ?, amount_cents = ?, current_version = ?, price_table_id = ?, updated_at = ? WHERE id = ?", content.title, requiredTotal(content), version, priceTable, nowIso(), id);
    audit(userActor(u), created ? "proposal.new_version" : "proposal.save", "proposal", id, { version });
    return { row: get<ProposalRow>("SELECT * FROM proposals WHERE id = ?", id)!, version, created };
  });
}

export function deleteDraft(u: User, id: number) {
  const row = getRow(u, id);
  if (row.status !== "rascunho" || row.sent_version) throw new AppError("not_draft", 409, "Só rascunhos que nunca foram enviados podem ser excluídos.");
  run("DELETE FROM proposals WHERE id = ?", id);
  audit(userActor(u), "proposal.delete", "proposal", id, { number: row.number });
}

export function setFollowUp(u: User, id: number, enabled: boolean) {
  const row = getRow(u, id);
  run("UPDATE proposals SET follow_up = ? WHERE id = ?", enabled ? 1 : 0, id);
  audit(userActor(u), "proposal.follow_up", "proposal", row.id, { enabled });
}

export interface SendResult {
  row: ProposalRow;
  link: string;
  emailed: boolean;
}

export async function sendProposal(u: User, id: number, baseUrl: string): Promise<SendResult> {
  const { row, content, client } = tx(() => {
    const row = getRow(u, id);
    if (!canTransition(row.status, "enviada")) throw new AppError("closed", 409, "Esta proposta já foi encerrada pelo cliente. Duplique-a para enviar de novo.");
    const content = loadVersion(id, row.current_version);
    const valid = validateProposal(content);
    if (!valid.ok) throw new AppError("invalid", 400, "A proposta tem campos inválidos. Abra o editor e corrija antes de enviar.", valid.errors);
    if (requiredTotal(content) <= 0) throw new AppError("no_value", 409, "O total está zerado. Informe os preços dos itens antes de enviar.");
    const validUntil = addDays(content.issuedOn, content.validDays);
    if (validUntil < todayIso()) throw new AppError("validity_passed", 409, "A validade desta proposta já passou. Atualize a data de emissão ou os dias de validade e salve.");
    run("UPDATE proposal_versions SET locked = 1 WHERE proposal_id = ? AND version = ?", id, row.current_version);
    run(
      "UPDATE proposals SET status = 'enviada', sent_version = ?, valid_until = ?, sent_at = COALESCE(sent_at, ?), updated_at = ?, closed_at = NULL WHERE id = ?",
      row.current_version, validUntil, nowIso(), nowIso(), id,
    );
    audit(userActor(u), row.sent_version ? "proposal.resend" : "proposal.send", "proposal", id, { version: row.current_version, valid_until: validUntil });
    return { row: get<ProposalRow>("SELECT * FROM proposals WHERE id = ?", id)!, content, client: content.client };
  });
  const link = `${baseUrl}/p/${row.public_token}`;
  let emailed = false;
  if (client.email) {
    await sendMail({
      kind: "proposal",
      to: client.email,
      proposalId: id,
      subject: `${content.issuer.name}: proposta ${row.number} para ${client.name}`,
      body: `Olá${client.contact ? `, ${client.contact}` : ""}.\n\nSegue a proposta "${content.title}" (${formatMoney(row.amount_cents, content.currency, "pt")}).\nVálida até ${row.valid_until}.\n\nAbra, escolha os opcionais e responda no próprio link:\n${link}\n\n${content.issuer.name}`,
    });
    emailed = true;
  }
  return { row, link, emailed };
}

// ---- leitura ----

export function listVersions(id: number): VersionRow[] {
  return all<VersionRow>(
    `SELECT v.version, v.content_hash, v.note, v.locked, v.created_at, u.name AS author
     FROM proposal_versions v JOIN users u ON u.id = v.created_by WHERE v.proposal_id = ? ORDER BY v.version DESC`,
    id,
  );
}

export function diffVersions(u: User, id: number, from: number, to: number): VersionDiff {
  getRow(u, id);
  return diffProposals(loadVersion(id, from), loadVersion(id, to));
}

export interface ListFilter {
  q?: string;
  status?: string;
  sellerId?: number;
  clientId?: number;
  from?: string;
  to?: string;
  sort?: string;
  dir?: string;
  page?: unknown;
  pageSize?: unknown;
}

const SORTS: Record<string, string> = {
  created: "p.created_at",
  updated: "p.updated_at",
  amount: "p.amount_cents",
  number: "p.number",
  status: "p.status",
  client: "c.name COLLATE NOCASE",
};

function where(u: User, f: ListFilter, withStatus = true) {
  const w: string[] = [];
  const a: (string | number)[] = [];
  if (u.role !== "owner") {
    w.push("p.seller_id = ?");
    a.push(u.id);
  }
  else if (f.sellerId) {
    w.push("p.seller_id = ?");
    a.push(f.sellerId);
  }
  if (f.clientId) {
    w.push("p.client_id = ?");
    a.push(f.clientId);
  }
  if (f.q) {
    w.push("(p.number LIKE ? ESCAPE '\\' OR p.title LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\')");
    a.push(like(f.q), like(f.q), like(f.q));
  }
  if (f.from && /^\d{4}-\d{2}-\d{2}$/.test(f.from)) {
    w.push("p.created_at >= ?");
    a.push(f.from);
  }
  if (f.to && /^\d{4}-\d{2}-\d{2}$/.test(f.to)) {
    w.push("p.created_at < ?");
    a.push(`${addDays(f.to, 1)}`);
  }
  const statuses = (f.status ?? "").split(",").filter((s): s is Status => (STATUSES as readonly string[]).includes(s));
  if (withStatus && statuses.length) {
    w.push(`p.status IN (${statuses.map(() => "?").join(",")})`);
    a.push(...statuses);
  }
  return { sql: w.length ? `WHERE ${w.join(" AND ")}` : "", args: a };
}

const FROM = "FROM proposals p JOIN clients c ON c.id = p.client_id JOIN users s ON s.id = p.seller_id";

export function listProposals(u: User, f: ListFilter): Paged<ProposalListRow> & { counts: Record<string, number> } {
  const p = pageParams(f, 15);
  const w = where(u, f);
  const total = get<{ c: number }>(`SELECT COUNT(*) c ${FROM} ${w.sql}`, ...w.args)!.c;
  const order = SORTS[f.sort ?? ""] ?? SORTS.created!;
  const dir = f.dir === "asc" ? "ASC" : "DESC";
  const items = all<ProposalListRow>(
    `SELECT p.*, c.name AS client_name, s.name AS seller_name,
       (SELECT COUNT(*) FROM views v WHERE v.proposal_id = p.id) AS views
     ${FROM} ${w.sql} ORDER BY ${order} ${dir}, p.id DESC LIMIT ? OFFSET ?`,
    ...w.args, p.pageSize, p.offset,
  );
  const wc = where(u, f, false);
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<string, number>;
  for (const r of all<{ status: string; c: number }>(`SELECT p.status, COUNT(*) c ${FROM} ${wc.sql} GROUP BY p.status`, ...wc.args)) counts[r.status] = r.c;
  return { ...paged(items, total, p), counts };
}

/** Todas as linhas do filtro (até 5000), para exportação. */
export function exportProposals(u: User, f: ListFilter): ProposalListRow[] {
  const w = where(u, f);
  return all<ProposalListRow>(
    `SELECT p.*, c.name AS client_name, s.name AS seller_name, (SELECT COUNT(*) FROM views v WHERE v.proposal_id = p.id) AS views
     ${FROM} ${w.sql} ORDER BY p.created_at DESC LIMIT 5000`,
    ...w.args,
  );
}

export interface ViewSummary {
  id: number;
  public_id: string;
  version: number;
  started_at: string;
  last_seen_at: string;
  total_ms: number;
  tracked: number;
  ip_trunc: string | null;
  sections: Record<string, number>;
}

export function viewSummaries(proposalId: number): ViewSummary[] {
  const rows = all<Omit<ViewSummary, "sections">>("SELECT id, public_id, version, started_at, last_seen_at, total_ms, tracked, ip_trunc FROM views WHERE proposal_id = ? ORDER BY id DESC LIMIT 50", proposalId);
  return rows.map((v) => ({
    ...v,
    sections: Object.fromEntries(all<{ section: string; ms: number }>("SELECT section, ms FROM view_sections WHERE view_id = ?", v.id).map((s) => [s.section, s.ms])),
  }));
}

export function timeline(u: User, id: number) {
  getRow(u, id);
  return all<{ at: string; actor_type: string; actor_label: string; action: string; detail: string }>(
    "SELECT at, actor_type, actor_label, action, detail FROM audit_log WHERE entity = 'proposal' AND entity_id = ? ORDER BY id DESC LIMIT 100",
    id,
  );
}

/** Expira o que passou da validade. Idempotente; roda no job e sob demanda na página pública. */
export function expireDue(proposalId?: number): number {
  const rows = all<ProposalRow>(
    `SELECT * FROM proposals WHERE status IN ('enviada','vista') AND valid_until IS NOT NULL AND valid_until < ? ${proposalId ? "AND id = ?" : ""}`,
    todayIso(), ...(proposalId ? [proposalId] : []),
  );
  for (const r of rows) {
    tx(() => {
      const cur = get<ProposalRow>("SELECT * FROM proposals WHERE id = ?", r.id)!;
      if (cur.status !== "enviada" && cur.status !== "vista") return;
      setStatus(cur, "expirada");
      audit({ type: "system", label: "sistema" }, "proposal.expired", "proposal", r.id, { valid_until: r.valid_until });
    });
  }
  return rows.length;
}

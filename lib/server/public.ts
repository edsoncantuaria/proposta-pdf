import { z } from "zod";
import { AppError, canonicalJson, hmac, nowIso, randomToken, rateLimit, sha256, todayIso, truncateIp, clock } from "./core";
import { audit } from "./audit";
import { all, get, run, tx } from "./db";
import { sendMail } from "./mailer";
import { contentHash, expireDue, loadVersion, setStatus, type ProposalRow } from "./proposals";
import { appSecret } from "./settings";
import { computeTotals, effectiveItems, formatMoney, type Proposal } from "@/lib/proposal";

export const SECTIONS = ["resumo", "escopo", "opcionais", "prazo", "condicoes", "aceite"] as const;
export type SectionKey = (typeof SECTIONS)[number];

export interface Acceptance {
  id: number;
  proposal_id: number;
  version: number;
  decision: "aceita" | "recusada";
  signer_name: string;
  signer_email: string;
  selected_ids: string;
  total_cents: number;
  doc_hash: string;
  ip_hash: string;
  ip_trunc: string;
  reason: string;
  created_at: string;
}

export interface PublicProposal {
  token: string;
  number: string;
  status: ProposalRow["status"];
  validUntil: string | null;
  version: number;
  content: Proposal;
  decision: { decision: Acceptance["decision"]; name: string; at: string; docHash: string; selectedIds: string[]; totalCents: number } | null;
}

const byToken = (token: string) => (typeof token === "string" && token.length >= 10 && token.length <= 64 ? get<ProposalRow>("SELECT * FROM proposals WHERE public_token = ?", token) : undefined);

/** Só o que foi enviado é público: rascunhos e tokens inexistentes dão o mesmo "não encontrado". */
export function getPublic(token: string): PublicProposal | null {
  const found = byToken(token);
  if (!found || !found.sent_version) return null;
  expireDue(found.id);
  const row = get<ProposalRow>("SELECT * FROM proposals WHERE id = ?", found.id)!;
  const a = get<Acceptance>("SELECT * FROM acceptances WHERE proposal_id = ?", row.id);
  return {
    token,
    number: row.number,
    status: row.status,
    validUntil: row.valid_until,
    version: row.sent_version!,
    content: loadVersion(row.id, row.sent_version!),
    decision: a ? { decision: a.decision, name: a.signer_name, at: a.created_at, docHash: a.doc_hash, selectedIds: JSON.parse(a.selected_ids) as string[], totalCents: a.total_cents } : null,
  };
}

export interface Ctx {
  ip: string;
  ua: string;
  /** Do Not Track / Global Privacy Control: a abertura conta, o tempo por seção e o hash do visitante não. */
  dnt: boolean;
}

const VIEW_REUSE_MS = 30 * 60_000;
const MAX_VIEW_MS = 4 * 3_600_000;

export function viewerHash(ctx: Ctx): string {
  return hmac(appSecret(), `${ctx.ip}|${ctx.ua}|${todayIso()}`).slice(0, 16);
}

/** Abertura: cria (ou reaproveita, em até 30 min) a sessão de leitura e move enviada → vista. */
export async function trackOpen(token: string, ctx: Ctx): Promise<{ viewId: string; tracked: boolean } | null> {
  const found = byToken(token);
  if (!found || !found.sent_version) return null;
  if (!rateLimit(`open:${ctx.ip}`, 60, 60_000)) throw new AppError("rate_limited", 429, "Muitas requisições. Tente de novo em instantes.");
  expireDue(found.id);
  const row = get<ProposalRow>("SELECT * FROM proposals WHERE id = ?", found.id)!;
  if (row.status !== "enviada" && row.status !== "vista") return null;

  const vh = ctx.dnt ? null : viewerHash(ctx);
  const since = new Date(clock.now().getTime() - VIEW_REUSE_MS).toISOString();
  const reuse = vh ? get<{ public_id: string }>("SELECT public_id FROM views WHERE proposal_id = ? AND version = ? AND viewer_hash = ? AND last_seen_at > ? ORDER BY id DESC LIMIT 1", row.id, row.sent_version!, vh, since) : undefined;
  if (reuse) return { viewId: reuse.public_id, tracked: true };

  const publicId = randomToken(12);
  const firstView = tx(() => {
    run(
      "INSERT INTO views (public_id, proposal_id, version, viewer_hash, ip_trunc, tracked, started_at, last_seen_at) VALUES (?,?,?,?,?,?,?,?)",
      publicId, row.id, row.sent_version!, vh, ctx.dnt ? null : truncateIp(ctx.ip), ctx.dnt ? 0 : 1, nowIso(), nowIso(),
    );
    if (row.status !== "enviada") return false;
    setStatus(row, "vista");
    run("UPDATE proposals SET first_viewed_at = COALESCE(first_viewed_at, ?) WHERE id = ?", nowIso(), row.id);
    audit({ type: "client", label: "cliente" }, "proposal.viewed", "proposal", row.id, { version: row.sent_version });
    return true;
  });
  if (firstView) await notifySeller(row, "view");
  return { viewId: publicId, tracked: !ctx.dnt };
}

const progressSchema = z.record(z.string(), z.number().finite());

/** Soma milissegundos por seção. Limita cada lote (60 s por seção) e o total (4 h) para um cliente mal-intencionado não distorcer a métrica. */
export function trackProgress(token: string, viewId: string, sections: unknown, ctx: Ctx): { accepted: boolean } {
  const found = byToken(token);
  const view = found && typeof viewId === "string" ? get<{ id: number; tracked: number; total_ms: number }>("SELECT id, tracked, total_ms FROM views WHERE public_id = ? AND proposal_id = ?", viewId, found.id) : undefined;
  if (!view) return { accepted: false };
  if (!view.tracked) return { accepted: true };
  if (!rateLimit(`progress:${viewId}`, 240, 3_600_000) || !rateLimit(`progress-ip:${ctx.ip}`, 300, 60_000)) throw new AppError("rate_limited", 429, "Muitas requisições.");
  const parsed = progressSchema.safeParse(sections);
  if (!parsed.success) throw new AppError("invalid", 400, "Formato de tempo inválido.");
  let add = 0;
  tx(() => {
    for (const [key, raw] of Object.entries(parsed.data)) {
      if (!(SECTIONS as readonly string[]).includes(key)) continue;
      const ms = Math.min(60_000, Math.max(0, Math.round(raw)));
      if (!ms || view.total_ms + add + ms > MAX_VIEW_MS) continue;
      add += ms;
      run("INSERT INTO view_sections (view_id, section, ms) VALUES (?,?,?) ON CONFLICT(view_id, section) DO UPDATE SET ms = ms + excluded.ms", view.id, key, ms);
    }
    run("UPDATE views SET total_ms = total_ms + ?, last_seen_at = ? WHERE id = ?", add, nowIso(), view.id);
  });
  return { accepted: true };
}

// ---- aceite ----

/** Hash do documento aceito: versão exata + opcionais escolhidos + total. Recalculável a qualquer momento. */
export function documentHash(content: Proposal, selectedIds: string[], totalCents: number): string {
  return sha256(canonicalJson({ content, selected: [...selectedIds].sort(), total: totalCents }));
}

const acceptSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome completo.").max(80),
  email: z.string().trim().max(120).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "E-mail inválido.").default(""),
  selectedIds: z.array(z.string().max(16)).max(60).default([]),
  confirm: z.literal(true, { error: "Marque a confirmação para aceitar." }),
});

function openForDecision(token: string): { row: ProposalRow; content: Proposal } {
  const found = byToken(token);
  if (!found || !found.sent_version) throw new AppError("not_found", 404, "Proposta não encontrada.");
  expireDue(found.id);
  const row = get<ProposalRow>("SELECT * FROM proposals WHERE id = ?", found.id)!;
  return { row, content: loadVersion(row.id, row.sent_version!) };
}

function fields(e: z.ZodError) {
  const f: Record<string, string> = {};
  for (const i of e.issues) f[i.path.join(".") || "form"] ??= i.message;
  return new AppError("invalid", 400, Object.values(f)[0] ?? "Dados inválidos.", f);
}

export async function acceptProposal(token: string, raw: unknown, ctx: Ctx): Promise<{ already: boolean; acceptance: Acceptance }> {
  if (!rateLimit(`decide:${ctx.ip}`, 10, 10 * 60_000)) throw new AppError("rate_limited", 429, "Muitas tentativas. Aguarde alguns minutos.");
  const { row, content } = openForDecision(token);
  const existing = get<Acceptance>("SELECT * FROM acceptances WHERE proposal_id = ?", row.id);
  if (existing) {
    if (existing.decision === "aceita") return { already: true, acceptance: existing };
    throw new AppError("already_declined", 409, "Esta proposta foi recusada. Peça uma nova ao vendedor.");
  }
  if (row.status === "expirada") throw new AppError("expired", 409, `Esta proposta venceu em ${row.valid_until}. Peça uma renovação ao vendedor.`);
  if (row.status !== "enviada" && row.status !== "vista") throw new AppError("not_open", 409, "Esta proposta não está aberta para aceite.");
  const p = acceptSchema.safeParse(raw);
  if (!p.success) throw fields(p.error);

  const optionalIds = new Set(content.items.filter((i) => i.optional && i.id).map((i) => i.id!));
  const selected = [...new Set(p.data.selectedIds)];
  if (selected.some((id) => !optionalIds.has(id))) throw new AppError("invalid_selection", 400, "A seleção de opcionais não corresponde a esta versão. Recarregue a página.");
  const total = computeTotals(effectiveItems(content.items, selected), content.downPaymentPercent).totalCents;
  const hash = documentHash(content, selected, total);

  const acceptance = tx(() => {
    // Reconfere dentro da transação: dois aceites simultâneos não passam os dois.
    const cur = get<ProposalRow>("SELECT * FROM proposals WHERE id = ?", row.id)!;
    if (get("SELECT 1 FROM acceptances WHERE proposal_id = ?", row.id) || (cur.status !== "enviada" && cur.status !== "vista"))
      throw new AppError("conflict", 409, "Esta proposta acabou de receber uma resposta. Recarregue a página.");
    const id = Number(
      run(
        `INSERT INTO acceptances (proposal_id, version, decision, signer_name, signer_email, selected_ids, total_cents, doc_hash, ip_hash, ip_trunc, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        row.id, row.sent_version!, "aceita", p.data.name, p.data.email, JSON.stringify(selected), total, hash, hmac(appSecret(), ctx.ip), truncateIp(ctx.ip), nowIso(),
      ).lastInsertRowid,
    );
    setStatus(cur, "aceita", { closed: true });
    run("UPDATE proposals SET amount_cents = ? WHERE id = ?", total, row.id);
    audit({ type: "client", label: p.data.name }, "proposal.accepted", "proposal", row.id, { version: row.sent_version, total_cents: total, doc_hash: hash, optionals: selected.length });
    return get<Acceptance>("SELECT * FROM acceptances WHERE id = ?", id)!;
  });

  await notifySeller(row, "accept", { name: p.data.name, total, currency: content.currency, hash });
  if (p.data.email)
    await sendMail({
      kind: "receipt",
      to: p.data.email,
      proposalId: row.id,
      subject: `Comprovante de aceite da proposta ${row.number}`,
      body: `Olá, ${p.data.name}.\n\nRegistramos seu aceite da proposta "${content.title}" (${row.number}, versão ${row.sent_version}) no valor de ${formatMoney(total, content.currency, "pt")}.\nData: ${acceptance.created_at}\nHash do documento (SHA-256): ${hash}\n\n${content.issuer.name}`,
    });
  return { already: false, acceptance };
}

export async function declineProposal(token: string, raw: { name?: unknown; reason?: unknown }, ctx: Ctx): Promise<Acceptance> {
  if (!rateLimit(`decide:${ctx.ip}`, 10, 10 * 60_000)) throw new AppError("rate_limited", 429, "Muitas tentativas. Aguarde alguns minutos.");
  const { row, content } = openForDecision(token);
  const existing = get<Acceptance>("SELECT * FROM acceptances WHERE proposal_id = ?", row.id);
  if (existing) {
    if (existing.decision === "recusada") return existing;
    throw new AppError("already_accepted", 409, "Esta proposta já foi aceita.");
  }
  if (row.status !== "enviada" && row.status !== "vista") throw new AppError("not_open", 409, row.status === "expirada" ? "Esta proposta venceu e não aceita resposta." : "Esta proposta não está aberta.");
  const name = typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 80) : "Cliente";
  const reason = typeof raw.reason === "string" ? raw.reason.trim().slice(0, 500) : "";
  const hash = documentHash(content, [], 0);
  const out = tx(() => {
    const cur = get<ProposalRow>("SELECT * FROM proposals WHERE id = ?", row.id)!;
    if (get("SELECT 1 FROM acceptances WHERE proposal_id = ?", row.id) || (cur.status !== "enviada" && cur.status !== "vista"))
      throw new AppError("conflict", 409, "Esta proposta acabou de receber uma resposta. Recarregue a página.");
    const id = Number(
      run(
        `INSERT INTO acceptances (proposal_id, version, decision, signer_name, signer_email, selected_ids, total_cents, doc_hash, ip_hash, ip_trunc, reason, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        row.id, row.sent_version!, "recusada", name, "", "[]", 0, hash, hmac(appSecret(), ctx.ip), truncateIp(ctx.ip), reason, nowIso(),
      ).lastInsertRowid,
    );
    setStatus(cur, "recusada", { closed: true });
    audit({ type: "client", label: name }, "proposal.declined", "proposal", row.id, { version: row.sent_version, reason });
    return get<Acceptance>("SELECT * FROM acceptances WHERE id = ?", id)!;
  });
  await notifySeller(row, "decline", { name, reason });
  return out;
}

/** Recalcula o hash a partir da versão guardada e compara com o registrado no aceite. */
export function verifyAcceptance(proposalId: number): { ok: boolean; stored: string; expected: string } | null {
  const a = get<Acceptance>("SELECT * FROM acceptances WHERE proposal_id = ? AND decision = 'aceita'", proposalId);
  if (!a) return null;
  const v = get<{ content: string; content_hash: string }>("SELECT content, content_hash FROM proposal_versions WHERE proposal_id = ? AND version = ?", proposalId, a.version)!;
  const content = JSON.parse(v.content) as Proposal;
  const selected = JSON.parse(a.selected_ids) as string[];
  const total = computeTotals(effectiveItems(content.items, selected), content.downPaymentPercent).totalCents;
  const expected = documentHash(content, selected, total);
  return { ok: expected === a.doc_hash && contentHash(content) === v.content_hash && total === a.total_cents, stored: a.doc_hash, expected };
}

export const getAcceptance = (proposalId: number) => get<Acceptance>("SELECT * FROM acceptances WHERE proposal_id = ?", proposalId);

async function notifySeller(row: ProposalRow, kind: "view" | "accept" | "decline", d: { name?: string; total?: number; currency?: Proposal["currency"]; hash?: string; reason?: string } = {}) {
  const seller = get<{ email: string; name: string }>("SELECT email, name FROM users WHERE id = ?", row.seller_id);
  if (!seller) return;
  const subjects = { view: `Abriram a proposta ${row.number}`, accept: `Proposta ${row.number} aceita`, decline: `Proposta ${row.number} recusada` };
  const bodies = {
    view: `O cliente abriu "${row.title}" agora. Bom momento para um contato curto.`,
    accept: `${d.name} aceitou "${row.title}" por ${formatMoney(d.total ?? 0, d.currency ?? "BRL", "pt")}.\nHash do documento: ${d.hash}`,
    decline: `${d.name} recusou "${row.title}".${d.reason ? `\nMotivo informado: ${d.reason}` : ""}`,
  };
  await sendMail({ kind: `notify_${kind}`, to: seller.email, proposalId: row.id, subject: subjects[kind], body: `Olá, ${seller.name}.\n\n${bodies[kind]}` });
}

export function sectionTotals(proposalId: number): Record<string, { ms: number; views: number }> {
  const out: Record<string, { ms: number; views: number }> = {};
  for (const r of all<{ section: string; ms: number; v: number }>(
    "SELECT s.section, SUM(s.ms) ms, COUNT(DISTINCT s.view_id) v FROM view_sections s JOIN views w ON w.id = s.view_id WHERE w.proposal_id = ? GROUP BY s.section",
    proposalId,
  ))
    out[r.section] = { ms: r.ms, views: r.v };
  return out;
}

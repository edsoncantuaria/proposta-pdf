import type { Db } from "@/lib/db";
import { nowIso } from "@/lib/clock";
import { newId } from "@/lib/crypto";
import { badRequest, conflict, notFound } from "./errors";
import { logEvent, ownedProposal } from "./proposals";

export type AttachmentView = { id: string; filename: string; size: number; createdAt: string };

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PER_PROPOSAL = 5;

export function listAttachments(db: Db, ws: string, proposalId: string): AttachmentView[] {
  ownedProposal(db, ws, proposalId);
  return db
    .prepare("SELECT id, filename, size, created_at AS createdAt FROM proposal_attachments WHERE workspace_id=? AND proposal_id=? ORDER BY created_at DESC")
    .all(ws, proposalId) as AttachmentView[];
}

export function listPublicAttachments(db: Db, proposalId: string): AttachmentView[] {
  return db
    .prepare("SELECT id, filename, size, created_at AS createdAt FROM proposal_attachments WHERE proposal_id=? ORDER BY created_at DESC")
    .all(proposalId) as AttachmentView[];
}

export function addAttachment(db: Db, ws: string, proposalId: string, input: { filename: string; bytes: Uint8Array }): AttachmentView {
  ownedProposal(db, ws, proposalId);
  const count = (db.prepare("SELECT count(*) n FROM proposal_attachments WHERE proposal_id=?").get(proposalId) as { n: number }).n;
  if (count >= MAX_PER_PROPOSAL) throw conflict("too_many_attachments", `Limite de ${MAX_PER_PROPOSAL} anexos por proposta.`);
  if (input.bytes.byteLength < 8 || input.bytes.byteLength > MAX_BYTES) {
    throw badRequest("invalid_pdf", "Envie um arquivo PDF de até 5 MB.");
  }
  const head = Buffer.from(input.bytes.subarray(0, 5)).toString("ascii");
  if (head !== "%PDF-") throw badRequest("invalid_pdf", "O anexo precisa ser um PDF válido.");

  const safeName = (input.filename || "anexo.pdf").replace(/[^\w.\- ]+/g, "_").slice(0, 120);
  const id = newId();
  const at = nowIso();
  db.prepare(
    "INSERT INTO proposal_attachments (id, workspace_id, proposal_id, filename, size, mime, content, created_at) VALUES (?,?,?,?,?,'application/pdf',?,?)",
  ).run(id, ws, proposalId, safeName, input.bytes.byteLength, input.bytes, at);
  logEvent(db, proposalId, null, "attachment_added", { filename: safeName });
  return { id, filename: safeName, size: input.bytes.byteLength, createdAt: at };
}

export function deleteAttachment(db: Db, ws: string, proposalId: string, attId: string): void {
  ownedProposal(db, ws, proposalId);
  const res = db.prepare("DELETE FROM proposal_attachments WHERE id=? AND workspace_id=? AND proposal_id=?").run(attId, ws, proposalId);
  if (!res.changes) throw notFound();
  logEvent(db, proposalId, null, "attachment_removed");
}

export function getAttachmentContent(db: Db, ws: string, proposalId: string, attId: string): { bytes: Uint8Array; filename: string } {
  ownedProposal(db, ws, proposalId);
  const r = db
    .prepare("SELECT content, filename FROM proposal_attachments WHERE id=? AND workspace_id=? AND proposal_id=?")
    .get(attId, ws, proposalId) as { content: Uint8Array; filename: string } | undefined;
  if (!r) throw notFound();
  return { bytes: new Uint8Array(r.content), filename: r.filename };
}

export function getPublicAttachmentContent(db: Db, token: string, attId: string): { bytes: Uint8Array; filename: string } {
  const r = db
    .prepare(
      `SELECT a.content, a.filename FROM proposal_attachments a
       JOIN versions v ON v.proposal_id=a.proposal_id
       WHERE a.id=? AND v.token=? LIMIT 1`,
    )
    .get(attId, token) as { content: Uint8Array; filename: string } | undefined;
  if (!r) throw notFound();
  return { bytes: new Uint8Array(r.content), filename: r.filename };
}

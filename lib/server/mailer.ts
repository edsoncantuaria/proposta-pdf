import { all, get, run } from "./db";
import { log, nowIso } from "./core";
import { paged, pageParams, type Paged } from "./page";

export interface Mail {
  kind: string;
  to: string;
  subject: string;
  body: string;
  proposalId?: number | null;
}

type Fetch = typeof fetch;
let fetchImpl: Fetch = (...a) => fetch(...a);
/** Para testes do driver HTTP, sem rede. */
export const setMailFetch = (f: Fetch) => (fetchImpl = f);

const driverName = () => (process.env.MAIL_DRIVER === "resend" && process.env.RESEND_API_KEY ? "resend" : "log");

/**
 * Driver de e-mail. `log` (padrão, dev e demo): grava na caixa de saída do app e no log estruturado.
 * `resend`: POST em api.resend.com (MAIL_FROM e RESEND_API_KEY do ambiente). Toda mensagem fica em `outbox`.
 */
export async function sendMail(mail: Mail): Promise<void> {
  if (!mail.to) return;
  const driver = driverName();
  const id = Number(
    run(
      "INSERT INTO outbox (at, kind, to_addr, subject, body, proposal_id, driver, status) VALUES (?,?,?,?,?,?,?, 'queued')",
      nowIso(), mail.kind, mail.to, mail.subject, mail.body, mail.proposalId ?? null, driver,
    ).lastInsertRowid,
  );
  if (driver === "log") {
    run("UPDATE outbox SET status = 'logged' WHERE id = ?", id);
    log("info", "mail", { kind: mail.kind, to: mail.to, subject: mail.subject });
    return;
  }
  try {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM ?? "propostas@localhost", to: [mail.to], subject: mail.subject, text: mail.body }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    run("UPDATE outbox SET status = 'sent' WHERE id = ?", id);
  } catch (e) {
    run("UPDATE outbox SET status = 'failed', error = ? WHERE id = ?", String(e instanceof Error ? e.message : e).slice(0, 200), id);
    log("error", "mail_failed", { kind: mail.kind });
  }
}

export interface OutboxRow {
  id: number;
  at: string;
  kind: string;
  to_addr: string;
  subject: string;
  body: string;
  proposal_id: number | null;
  driver: string;
  status: string;
}

export function listOutbox(raw: { page?: unknown; kind?: string }): Paged<OutboxRow> {
  const p = pageParams(raw, 20);
  const w = raw.kind ? "WHERE kind = ?" : "";
  const args = raw.kind ? [raw.kind] : [];
  const total = get<{ c: number }>(`SELECT COUNT(*) c FROM outbox ${w}`, ...args)!.c;
  return paged(all<OutboxRow>(`SELECT * FROM outbox ${w} ORDER BY id DESC LIMIT ? OFFSET ?`, ...args, p.pageSize, p.offset), total, p);
}

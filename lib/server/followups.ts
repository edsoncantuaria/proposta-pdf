import { clock, nowIso } from "./core";
import { audit } from "./audit";
import { all, get, run } from "./db";
import { sendMail } from "./mailer";
import { expireDue, loadVersion, type ProposalRow } from "./proposals";
import { formatMoney } from "@/lib/proposal";

export const FOLLOW_UP_RULES = {
  /** Enviada e nunca aberta há N dias. */
  nao_aberta: 3,
  /** Vista e sem resposta há N dias desde a primeira abertura. */
  sem_resposta: 5,
  /** Faltam N dias (ou menos) para vencer. */
  vencendo: 2,
} as const;
export type FollowUpKind = keyof typeof FOLLOW_UP_RULES;

const DAY = 86_400_000;

/** O que está devido agora para uma proposta (função pura, testável com datas fixas). */
export function dueKinds(p: Pick<ProposalRow, "status" | "sent_at" | "first_viewed_at" | "valid_until">, now: Date): FollowUpKind[] {
  const out: FollowUpKind[] = [];
  const age = (iso: string | null) => (iso ? (now.getTime() - new Date(iso).getTime()) / DAY : 0);
  if (p.status === "enviada" && !p.first_viewed_at && p.sent_at && age(p.sent_at) >= FOLLOW_UP_RULES.nao_aberta) out.push("nao_aberta");
  if (p.status === "vista" && p.first_viewed_at && age(p.first_viewed_at) >= FOLLOW_UP_RULES.sem_resposta) out.push("sem_resposta");
  if ((p.status === "enviada" || p.status === "vista") && p.valid_until) {
    const left = (new Date(`${p.valid_until}T23:59:59Z`).getTime() - now.getTime()) / DAY;
    if (left >= 0 && left <= FOLLOW_UP_RULES.vencendo) out.push("vencendo");
  }
  return out;
}

const COPY: Record<FollowUpKind, (title: string, contact: string, money: string, link: string, until: string) => { subject: string; body: string }> = {
  nao_aberta: (t, c, m, l) => ({
    subject: `Você recebeu a proposta "${t}"`,
    body: `Olá${c ? `, ${c}` : ""}.\n\nEnviamos a proposta "${t}" (${m}) há alguns dias e ela ainda não foi aberta. Pode ter caído em outra caixa de entrada.\n\n${l}`,
  }),
  sem_resposta: (t, c, m, l) => ({
    subject: `Dúvidas sobre a proposta "${t}"?`,
    body: `Olá${c ? `, ${c}` : ""}.\n\nVocê abriu a proposta "${t}" (${m}). Se algum item ficou em dúvida ou se quer ajustar os opcionais, responda este e-mail ou use o link.\n\n${l}`,
  }),
  vencendo: (t, c, m, l, u) => ({
    subject: `A proposta "${t}" vence em breve`,
    body: `Olá${c ? `, ${c}` : ""}.\n\nA proposta "${t}" (${m}) vale até ${u}. Depois dessa data os valores precisam ser reconfirmados.\n\n${l}`,
  }),
};

/**
 * Job: envia cada lembrete no máximo uma vez por (proposta, versão, tipo) e só com o follow-up ligado.
 * A chave primária de `follow_up_log` torna a execução repetida inofensiva.
 */
export async function runFollowUps(baseUrl: string, now: Date = clock.now()): Promise<number> {
  expireDue();
  const rows = all<ProposalRow>("SELECT * FROM proposals WHERE follow_up = 1 AND status IN ('enviada','vista') AND sent_version IS NOT NULL");
  let sent = 0;
  for (const p of rows) {
    for (const kind of dueKinds(p, now)) {
      const claimed = run("INSERT OR IGNORE INTO follow_up_log (proposal_id, version, kind, sent_at) VALUES (?,?,?,?)", p.id, p.sent_version!, kind, nowIso());
      if (!claimed.changes) continue;
      const content = loadVersion(p.id, p.sent_version!);
      const copy = COPY[kind](content.title, content.client.contact, formatMoney(p.amount_cents, content.currency, "pt"), `${baseUrl}/p/${p.public_token}`, p.valid_until ?? "");
      if (content.client.email) await sendMail({ kind: `followup_${kind}`, to: content.client.email, proposalId: p.id, ...copy });
      const seller = get<{ email: string }>("SELECT email FROM users WHERE id = ?", p.seller_id);
      if (seller) await sendMail({ kind: "followup_internal", to: seller.email, proposalId: p.id, subject: `Lembrete enviado: ${p.number}`, body: `O follow-up "${kind}" foi enviado${content.client.email ? ` para ${content.client.email}` : " (cliente sem e-mail: copie o link e envie você mesmo)"}.` });
      audit({ type: "system", label: "follow-up" }, "followup.sent", "proposal", p.id, { kind, version: p.sent_version });
      sent++;
    }
  }
  return sent;
}

/** Retenção: remove leituras brutas antigas (as agregações do funil ficam em propostas/aceites). */
export function purgeOldViews(days = 365, now: Date = clock.now()): number {
  const cutoff = new Date(now.getTime() - days * DAY).toISOString();
  return Number(run("DELETE FROM views WHERE started_at < ?", cutoff).changes);
}

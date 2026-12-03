export const STATUSES = ["rascunho", "enviada", "vista", "aceita", "recusada", "expirada"] as const;
export type Status = (typeof STATUSES)[number];

const allowed: Record<Status, Status[]> = {
  rascunho: ["enviada"],
  enviada: ["vista", "aceita", "recusada", "expirada"],
  vista: ["aceita", "recusada", "expirada"],
  aceita: [],
  recusada: [],
  expirada: ["enviada"], // prorrogar: o chamador cria nova versão
};

export class TransitionError extends Error {
  constructor(public from: Status, public to: Status) {
    super(`transição inválida: ${from} -> ${to}`);
  }
}

export function canTransition(from: Status, to: Status): boolean {
  return allowed[from].includes(to);
}

export function assertTransition(from: Status, to: Status): void {
  if (!canTransition(from, to)) throw new TransitionError(from, to);
}

/** Estado aberto: o cliente ainda pode responder. */
export function isOpen(s: Status): boolean {
  return s === "enviada" || s === "vista";
}

const PREVIEW_UA = /(whatsapp|facebookexternalhit|slackbot|twitterbot|telegrambot|linkedinbot|discordbot|skypeuripreview|googlebot|bingbot|bot\b|crawler|spider|preview)/i;

/** Heurística de "vista": ignora HEAD e pré-visualizadores de mensagem. */
export function countsAsView(method: string, userAgent: string | null): boolean {
  if (method.toUpperCase() === "HEAD") return false;
  if (!userAgent) return false;
  return !PREVIEW_UA.test(userAgent);
}

import { formatMoney } from "./money";
import type { Locale } from "./types";

/** Mensagem sugerida para o dono copiar para o WhatsApp (editável na tela). */
export function followUpMessage(o: { locale: Locale; client: string; title: string; totalCents: number; expiresAt: string | null; link: string }): string {
  const money = formatMoney(o.totalCents, o.locale);
  const until = o.expiresAt ? new Date(o.expiresAt).toLocaleDateString(o.locale === "en" ? "en-GB" : "pt-BR", { timeZone: "UTC" }) : "";
  if (o.locale === "en") {
    return `Hi ${o.client}! Just checking whether you had a chance to look at the proposal "${o.title}" (${money}).${until ? ` It is valid until ${until}.` : ""} Any questions, just say.\n${o.link}`;
  }
  return `Oi, ${o.client}! Passando para saber se deu para olhar a proposta "${o.title}" (${money}).${until ? ` Ela vale até ${until}.` : ""} Qualquer dúvida, é só falar.\n${o.link}`;
}

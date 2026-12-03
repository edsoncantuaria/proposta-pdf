import type { Currency } from "./proposal";

const TZ = "America/Sao_Paulo";

export const STATUS_LABEL: Record<string, string> = {
  rascunho: "Rascunho",
  enviada: "Enviada",
  vista: "Vista",
  aceita: "Aceita",
  recusada: "Recusada",
  expirada: "Expirada",
};

export const SECTION_LABEL: Record<string, string> = {
  resumo: "Resumo",
  escopo: "Escopo e valores",
  opcionais: "Opcionais",
  prazo: "Prazo",
  condicoes: "Condições",
  aceite: "Aceite",
};

export const money = (cents: number, currency: Currency = "BRL") =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100).replace(/ /g, " ");

export const shortDate = (iso: string | null | undefined) => (iso ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: TZ }).format(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso)) : "—");
export const dateTime = (iso: string | null | undefined) => (iso ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: TZ }).format(new Date(iso)) : "—");

/** Agora em ms; PP_FIXED_NOW fixa o relógio nos testes visuais (só servidor). */
const nowMs = () => (typeof process !== "undefined" && process.env.PP_FIXED_NOW ? Date.parse(process.env.PP_FIXED_NOW) : Date.now());

export function ago(iso: string | null | undefined, now = nowMs()): string {
  if (!iso) return "—";
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 90) return "agora";
  const m = Math.round(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ontem" : `há ${d} dias`;
}

export function seconds(s: number): string {
  if (s < 60) return `${Math.round(s)} s`;
  return `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")} s`;
}

export const percent = (r: number) => `${(r * 100).toFixed(r > 0 && r < 0.1 ? 1 : 0).replace(".", ",")}%`;
export const days = (d: number | null) => (d === null ? "—" : d < 1 ? "menos de 1 dia" : `${d.toFixed(1).replace(".", ",")} dias`);

/** "1.234,56" ou "1234.56" → centavos inteiros; NaN se inválido. */
export function parseMoneyToCents(raw: string): number {
  const t = raw.trim().replace(/[^\d.,-]/g, "");
  if (!t) return Number.NaN;
  const normalized = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  const n = Number(normalized);
  return Number.isFinite(n) ? Math.round(n * 100) : Number.NaN;
}

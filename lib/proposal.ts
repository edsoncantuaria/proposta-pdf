import { z } from "zod";
import type { PaletteName } from "./pdf/tokens";
import { INTL_TAG, type Locale } from "./i18n";

// Sem `new Function`: a CSP não permite eval e o zod o testaria no navegador (violação reportada).
z.config({ jitless: true });

export const CURRENCIES = ["BRL", "USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const LIMITS = { items: 60, terms: 12 } as const;

export interface ProposalItem {
  /** Estável entre versões (base do diff e da escolha de opcionais). Gerado no servidor quando falta. */
  id?: string;
  /** Opcional: o cliente decide incluir; fora do total até ser escolhido. */
  optional?: boolean;
  description: string;
  details: string;
  quantity: number;
  unitPrice: number;
}

export interface Proposal {
  number: string;
  issuedOn: string; // AAAA-MM-DD
  validDays: number;
  palette: PaletteName;
  currency: Currency;
  issuer: { name: string; email: string; phone: string; taxId: string };
  client: { name: string; contact: string; email: string };
  title: string;
  intro: string;
  items: ProposalItem[];
  deadline: string;
  downPaymentPercent: number;
  terms: string[];
}

const text = (max: number) => z.string().trim().max(max, "tooLong");
const required = (max: number) => z.string().trim().min(1, "required").max(max, "tooLong");
const optionalEmail = z.string().trim().max(120, "tooLong").refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "email");
const requiredEmail = z.string().trim().min(1, "required").max(120, "tooLong").regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "email");
const num = { error: "number" } as const;

const isoDate = z.string().refine((v) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}, "date");

export const proposalSchema = z.object({
  number: required(24),
  issuedOn: isoDate,
  validDays: z.number(num).int("number").min(1, "min").max(365, "max"),
  palette: z.enum(["paper", "ink"], { error: "invalid" }),
  currency: z.enum(CURRENCIES, { error: "invalid" }),
  issuer: z.object({
    name: required(80),
    email: requiredEmail,
    phone: text(40),
    taxId: text(32),
  }),
  client: z.object({
    name: required(80),
    contact: text(80),
    email: optionalEmail,
  }),
  title: required(120),
  intro: text(1200),
  items: z
    .array(
      z.object({
        id: z.string().trim().regex(/^[a-z0-9]{1,16}$/, "invalid").optional(),
        optional: z.boolean().optional(),
        description: required(160),
        details: text(300),
        quantity: z.number(num).int("number").min(1, "min").max(999, "max"),
        unitPrice: z.number(num).min(0, "min").max(1_000_000, "max"),
      }),
    )
    .min(1, "items")
    .max(LIMITS.items, "items"),
  deadline: required(160),
  downPaymentPercent: z.number(num).int("number").min(0, "min").max(100, "max"),
  terms: z.array(z.string().trim().min(1, "required").max(240, "tooLong")).max(LIMITS.terms, "terms"),
});

export type ValidationResult =
  | { ok: true; data: Proposal }
  | { ok: false; errors: Record<string, string> };

/** Valida e normaliza (trim). Erros por caminho (`items.0.quantity`) com um código, traduzido na UI. */
export function validateProposal(input: unknown): ValidationResult {
  const parsed = proposalSchema.safeParse(input);
  if (parsed.success) return { ok: true, data: parsed.data };
  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path.join(".");
    if (key in errors) continue;
    errors[key] = issue.message in ERROR_CODES ? issue.message : "invalid";
  }
  return { ok: false, errors };
}

const ERROR_CODES: Record<string, true> = {
  required: true, tooLong: true, email: true, number: true, min: true, max: true, date: true, items: true, terms: true, invalid: true,
};

/** Reais com duas casas → centavos inteiros, sem o erro de ponto flutuante de `1.005 * 100`. */
export function toCents(value: number): number {
  return Math.round(Number((value * 100).toPrecision(12)));
}

export interface Totals {
  lineCents: number[];
  totalCents: number;
  downPaymentCents: number;
  balanceCents: number;
}

export function computeTotals(items: ProposalItem[], downPaymentPercent: number): Totals {
  const lineCents = items.map((i) => toCents(i.unitPrice) * i.quantity);
  const totalCents = lineCents.reduce((a, b) => a + b, 0);
  const downPaymentCents = Math.round((totalCents * downPaymentPercent) / 100);
  return { lineCents, totalCents, downPaymentCents, balanceCents: totalCents - downPaymentCents };
}

/** Itens que entram no valor: os obrigatórios mais os opcionais escolhidos (`null` = só obrigatórios). */
export function effectiveItems(items: ProposalItem[], selectedIds: ReadonlySet<string> | readonly string[] | null): ProposalItem[] {
  const chosen = new Set(selectedIds ?? []);
  return items.filter((i) => !i.optional || (i.id !== undefined && chosen.has(i.id)));
}

export function formatMoney(cents: number, currency: Currency, locale: Locale): string {
  // O ICU às vezes usa U+202F (não existe na fonte do PDF); NBSP comum mantém o símbolo colado ao valor.
  return new Intl.NumberFormat(INTL_TAG[locale], { style: "currency", currency })
    .format(cents / 100)
    .replace(/ /g, " ");
}

export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_TAG[locale], { dateStyle: "medium", timeZone: "UTC" })
    .format(new Date(`${iso}T00:00:00Z`))
    .replace(/ /g, " ");
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

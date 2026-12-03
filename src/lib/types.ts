import { z } from "zod";

const money = z.number().int().min(0).max(100_000_000_00);
const bp = z.number().int().min(0).max(10_000);

export const itemSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().max(1000).default(""),
  unit: z.string().max(20).default(""),
  group: z.string().trim().max(120).default(""),
  optional: z.boolean().default(false),
  qtyH: z.number().int().min(1).max(10_000_000),
  priceCents: money,
});

const discountSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("none") }),
  z.object({ type: z.literal("pct"), bp }),
  z.object({ type: z.literal("fixed"), cents: money }),
]);

const phaseSchema = z.object({
  name: z.string().trim().min(1).max(160),
  duration: z.string().trim().max(60).default(""),
  description: z.string().max(1000).default(""),
});
const clauseSchema = z.object({ title: z.string().trim().min(1).max(160), body: z.string().max(4000).default("") });

export const proposalDataSchema = z.object({
  title: z.string().trim().min(1).max(200),
  /** Contexto: o que entendemos do desafio do cliente. */
  context: z.string().max(4000).default(""),
  /** Objetivos, um por linha. */
  objectives: z.string().max(4000).default(""),
  /** Como o trabalho será conduzido. */
  approach: z.string().max(4000).default(""),
  scope: z.string().max(8000).default(""),
  /** Entregáveis, um por linha. */
  deliverables: z.string().max(4000).default(""),
  /** Fora do escopo, um por linha. */
  outOfScope: z.string().max(4000).default(""),
  /** Premissas e dependências do cliente, uma por linha. */
  assumptions: z.string().max(4000).default(""),
  phases: z.array(phaseSchema).max(30).default([]),
  /** Forma de pagamento (Pix, transferência, boleto), com dados do recebedor. */
  paymentNote: z.string().max(2000).default(""),
  clauses: z.array(clauseSchema).max(20).default([]),
  nextSteps: z.string().max(3000).default(""),
  showAbout: z.boolean().default(true),
  items: z.array(itemSchema).max(100),
  discount: discountSchema,
  tax: z.object({ bp: z.number().int().min(0).max(5000), mode: z.enum(["added", "included"]) }),
  installments: z.number().int().min(1).max(48),
  entry: discountSchema,
  validityDays: z.number().int().min(1).max(365),
  lang: z.enum(["pt-BR", "en"]),
  palette: z.enum(["papel", "tinta"]),
  terms: z.string().max(8000).default(""),
});
export type ProposalData = z.infer<typeof proposalDataSchema>;

export type Snapshot = {
  client: { name: string; company: string; email: string; document?: string };
  issuer: { name: string; email: string; legalName?: string; document?: string; phone?: string; website?: string; address?: string; about?: string; logo?: string };
};
export type StoredData = ProposalData & { snapshot?: Snapshot };

export const emptyData = (lang: "pt-BR" | "en"): ProposalData => ({
  title: lang === "en" ? "New proposal" : "Nova proposta",
  context: "",
  objectives: "",
  approach: "",
  scope: "",
  deliverables: "",
  outOfScope: "",
  assumptions: "",
  phases: [],
  paymentNote: "",
  clauses: [],
  nextSteps: "",
  showAbout: true,
  items: [],
  discount: { type: "none" },
  tax: { bp: 0, mode: "added" },
  installments: 1,
  entry: { type: "none" },
  validityDays: 15,
  lang,
  palette: "papel",
  terms: "",
});

export type Locale = "pt-BR" | "en";
export const localeSchema = z.enum(["pt-BR", "en"]);

export type ClientRow = { id: string; name: string; company: string; email: string; phone: string; document: string; notes: string; created_at: string };
export type VersionRow = {
  id: string; proposal_id: string; version: number; status: import("./status").Status; data: string; total_cents: number;
  token: string | null; doc_hash: string | null; decline_reason: string | null; created_at: string; updated_at: string;
  sent_at: string | null; expires_at: string | null; viewed_at: string | null; responded_at: string | null;
};

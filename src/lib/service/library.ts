import { z } from "zod";
import { digits as digitsOnly, isTaxId } from "@/lib/br";
import type { Db } from "@/lib/db";
import { nowIso } from "@/lib/clock";
import { newId } from "@/lib/crypto";
import { proposalDataSchema, type ClientRow, type ProposalData } from "@/lib/types";
import { badRequest, notFound } from "./errors";

// ---- Clientes ----
export const clientSchema = z.object({
  name: z.string().trim().min(1).max(160),
  company: z.string().trim().max(160).default(""),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email().max(200)]).default(""),
  phone: z.string().trim().max(40).default(""),
  document: z.union([z.literal(""), z.string().trim().max(20).refine(isTaxId, "document")]).default(""),
  notes: z.string().max(2000).default(""),
});
export type ClientInput = z.infer<typeof clientSchema>;

export const listClients = (db: Db, ws: string): (ClientRow & { proposals: number })[] =>
  db
    .prepare("SELECT c.*, (SELECT count(*) FROM proposals p WHERE p.client_id=c.id) AS proposals FROM clients c WHERE c.workspace_id=? ORDER BY lower(c.name)")
    .all(ws) as (ClientRow & { proposals: number })[];

export function createClient(db: Db, ws: string, input: unknown): ClientRow {
  const p = clientSchema.safeParse(input);
  if (!p.success) throw badRequest("client_invalid");
  const id = newId();
  const d = p.data;
  db.prepare("INSERT INTO clients (id, workspace_id, name, company, email, phone, document, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?)").run(id, ws, d.name, d.company, d.email, d.phone, d.document, d.notes, nowIso());
  return db.prepare("SELECT * FROM clients WHERE id=?").get(id) as ClientRow;
}

export function updateClient(db: Db, ws: string, id: string, input: unknown): ClientRow {
  const p = clientSchema.safeParse(input);
  if (!p.success) throw badRequest("client_invalid");
  const d = p.data;
  const r = db.prepare("UPDATE clients SET name=?, company=?, email=?, phone=?, document=?, notes=? WHERE id=? AND workspace_id=?").run(d.name, d.company, d.email, d.phone, d.document, d.notes, id, ws);
  if (r.changes === 0) throw notFound();
  return db.prepare("SELECT * FROM clients WHERE id=?").get(id) as ClientRow;
}

export function deleteClient(db: Db, ws: string, id: string): void {
  const r = db.prepare("DELETE FROM clients WHERE id=? AND workspace_id=?").run(id, ws);
  if (r.changes === 0) throw notFound();
}

// ---- Catálogo ----
export const catalogSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().max(1000).default(""),
  unit: z.string().trim().max(20).default(""),
  priceCents: z.number().int().min(0).max(100_000_000_00),
});
export type CatalogRow = { id: string; name: string; description: string; unit: string; priceCents: number };

const toCatalog = (r: Record<string, unknown>): CatalogRow => ({ id: r.id as string, name: r.name as string, description: r.description as string, unit: r.unit as string, priceCents: r.price_cents as number });

export const listCatalog = (db: Db, ws: string): CatalogRow[] =>
  (db.prepare("SELECT * FROM catalog_items WHERE workspace_id=? ORDER BY lower(name)").all(ws) as Record<string, unknown>[]).map(toCatalog);

export function createCatalogItem(db: Db, ws: string, input: unknown): CatalogRow {
  const p = catalogSchema.safeParse(input);
  if (!p.success) throw badRequest("catalog_invalid");
  const id = newId();
  db.prepare("INSERT INTO catalog_items (id, workspace_id, name, description, unit, price_cents, created_at) VALUES (?,?,?,?,?,?,?)").run(id, ws, p.data.name, p.data.description, p.data.unit, p.data.priceCents, nowIso());
  return toCatalog(db.prepare("SELECT * FROM catalog_items WHERE id=?").get(id) as Record<string, unknown>);
}

export function updateCatalogItem(db: Db, ws: string, id: string, input: unknown): CatalogRow {
  const p = catalogSchema.safeParse(input);
  if (!p.success) throw badRequest("catalog_invalid");
  const r = db.prepare("UPDATE catalog_items SET name=?, description=?, unit=?, price_cents=? WHERE id=? AND workspace_id=?").run(p.data.name, p.data.description, p.data.unit, p.data.priceCents, id, ws);
  if (r.changes === 0) throw notFound();
  return toCatalog(db.prepare("SELECT * FROM catalog_items WHERE id=?").get(id) as Record<string, unknown>);
}

export function deleteCatalogItem(db: Db, ws: string, id: string): void {
  if (db.prepare("DELETE FROM catalog_items WHERE id=? AND workspace_id=?").run(id, ws).changes === 0) throw notFound();
}

// ---- Modelos ----
export type TemplateRow = { id: string; name: string; data: ProposalData; createdAt: string };

export const listTemplates = (db: Db, ws: string): TemplateRow[] =>
  (db.prepare("SELECT * FROM templates WHERE workspace_id=? ORDER BY lower(name)").all(ws) as { id: string; name: string; data: string; created_at: string }[]).map((r) => ({
    id: r.id, name: r.name, data: JSON.parse(r.data), createdAt: r.created_at,
  }));

export function createTemplate(db: Db, ws: string, name: string, data: ProposalData): TemplateRow {
  const n = name.trim();
  if (!n || n.length > 120) throw badRequest("template_invalid");
  const parsed = proposalDataSchema.parse(data);
  const id = newId();
  db.prepare("INSERT INTO templates (id, workspace_id, name, data, created_at) VALUES (?,?,?,?,?)").run(id, ws, n, JSON.stringify(parsed), nowIso());
  return listTemplates(db, ws).find((t) => t.id === id)!;
}

export function getTemplate(db: Db, ws: string, id: string): TemplateRow {
  const t = listTemplates(db, ws).find((x) => x.id === id);
  if (!t) throw notFound();
  return t;
}

export function deleteTemplate(db: Db, ws: string, id: string): void {
  if (db.prepare("DELETE FROM templates WHERE id=? AND workspace_id=?").run(id, ws).changes === 0) throw notFound();
}

// ---- Conta ----
export const settingsSchema = z.object({
  name: z.string().trim().min(1).max(120),
  issuerEmail: z.union([z.literal(""), z.string().trim().toLowerCase().email().max(200)]),
  locale: z.enum(["pt-BR", "en"]),
  legalName: z.string().trim().max(160).default(""),
  document: z.union([z.literal(""), z.string().trim().max(20).refine(isTaxId, "document")]).default(""),
  phone: z.string().trim().max(40).default(""),
  website: z.string().trim().max(200).default(""),
  address: z.string().trim().max(300).default(""),
  about: z.string().max(3000).default(""),
  paymentInfo: z.string().max(2000).default(""),
});
export type Profile = { legalName: string; document: string; phone: string; website: string; address: string; about: string; paymentInfo: string };
export function getProfile(db: Db, ws: string): Profile {
  return db.prepare("SELECT legal_name AS legalName, document, phone, website, address, about, payment_info AS paymentInfo FROM workspaces WHERE id=?").get(ws) as Profile;
}
export function updateSettings(db: Db, ws: string, input: unknown): void {
  const p = settingsSchema.safeParse(input);
  if (!p.success) throw badRequest("settings_invalid");
  const d = p.data;
  db.prepare("UPDATE workspaces SET name=?, issuer_email=?, locale=?, legal_name=?, document=?, phone=?, website=?, address=?, about=?, payment_info=? WHERE id=?").run(
    d.name, d.issuerEmail, d.locale, d.legalName, digitsOnly(d.document), d.phone, d.website, d.address, d.about, d.paymentInfo, ws,
  );
}

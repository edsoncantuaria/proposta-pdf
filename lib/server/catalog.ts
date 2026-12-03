import { z } from "zod";
import { AppError, notFound, nowIso } from "./core";
import { audit, userActor } from "./audit";
import { all, get, run, tx } from "./db";
import { requireOwner, type User } from "./auth";
import { like, paged, pageParams, type Paged } from "./page";
import { validateProposal, type Proposal } from "@/lib/proposal";

export interface CatalogItem {
  id: number;
  sku: string;
  name: string;
  description: string;
  unit: string;
  base_price_cents: number;
  active: number;
}
export interface PriceTable {
  id: number;
  name: string;
  note: string;
}

const fail = (e: z.ZodError) => {
  const fields: Record<string, string> = {};
  for (const i of e.issues) fields[i.path.join(".")] ??= i.message;
  return new AppError("invalid", 400, Object.values(fields)[0] ?? "Dados inválidos.", fields);
};

const cents = z.number({ error: "Informe um valor." }).int("Use centavos inteiros.").min(0, "O valor não pode ser negativo.").max(100_000_000);
const itemSchema = z.object({
  sku: z.string().trim().min(1, "Informe o código.").max(24).regex(/^[A-Za-z0-9._-]+$/, "Use letras, números, ponto, hífen ou sublinhado."),
  name: z.string().trim().min(1, "Informe o nome do item.").max(160),
  description: z.string().trim().max(300).default(""),
  unit: z.string().trim().min(1).max(12).default("un"),
  base_price_cents: cents,
  active: z.boolean().default(true),
});

export function listCatalog(f: { q?: string; all?: boolean; page?: unknown; pageSize?: unknown }): Paged<CatalogItem> {
  const p = pageParams(f, 20);
  const where = [f.all ? "1=1" : "active = 1"];
  const args: (string | number)[] = [];
  if (f.q) {
    where.push("(name LIKE ? ESCAPE '\\' OR sku LIKE ? ESCAPE '\\')");
    args.push(like(f.q), like(f.q));
  }
  const w = where.join(" AND ");
  const total = get<{ c: number }>(`SELECT COUNT(*) c FROM catalog_items WHERE ${w}`, ...args)!.c;
  return paged(all<CatalogItem>(`SELECT * FROM catalog_items WHERE ${w} ORDER BY name COLLATE NOCASE LIMIT ? OFFSET ?`, ...args, p.pageSize, p.offset), total, p);
}

export function createItem(u: User, raw: unknown): CatalogItem {
  requireOwner(u);
  const p = itemSchema.safeParse(raw);
  if (!p.success) throw fail(p.error);
  if (get("SELECT 1 FROM catalog_items WHERE sku = ?", p.data.sku)) throw new AppError("sku_taken", 409, "Já existe um item com este código.", { sku: "Já existe um item com este código." });
  const d = p.data;
  const id = Number(run("INSERT INTO catalog_items (sku, name, description, unit, base_price_cents, active) VALUES (?,?,?,?,?,?)", d.sku, d.name, d.description, d.unit, d.base_price_cents, d.active ? 1 : 0).lastInsertRowid);
  audit(userActor(u), "catalog.create", "catalog_item", id, { sku: d.sku });
  return get<CatalogItem>("SELECT * FROM catalog_items WHERE id = ?", id)!;
}

export function updateItem(u: User, id: number, raw: unknown): CatalogItem {
  requireOwner(u);
  if (!get("SELECT 1 FROM catalog_items WHERE id = ?", id)) throw notFound("Item");
  const p = itemSchema.safeParse(raw);
  if (!p.success) throw fail(p.error);
  const d = p.data;
  const clash = get<{ id: number }>("SELECT id FROM catalog_items WHERE sku = ?", d.sku);
  if (clash && clash.id !== id) throw new AppError("sku_taken", 409, "Já existe um item com este código.", { sku: "Já existe um item com este código." });
  run("UPDATE catalog_items SET sku=?, name=?, description=?, unit=?, base_price_cents=?, active=? WHERE id=?", d.sku, d.name, d.description, d.unit, d.base_price_cents, d.active ? 1 : 0, id);
  audit(userActor(u), "catalog.update", "catalog_item", id, { sku: d.sku, base_price_cents: d.base_price_cents });
  return get<CatalogItem>("SELECT * FROM catalog_items WHERE id = ?", id)!;
}

// ---- tabelas de preço ----

export const listPriceTables = () => all<PriceTable>("SELECT * FROM price_tables ORDER BY id");

export function createPriceTable(u: User, raw: { name?: unknown; note?: unknown }): PriceTable {
  requireOwner(u);
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name || name.length > 60) throw new AppError("invalid", 400, "Informe o nome da tabela (até 60 caracteres).", { name: "Informe o nome." });
  if (get("SELECT 1 FROM price_tables WHERE name = ?", name)) throw new AppError("name_taken", 409, "Já existe uma tabela com este nome.", { name: "Nome já usado." });
  const id = Number(run("INSERT INTO price_tables (name, note) VALUES (?,?)", name, typeof raw.note === "string" ? raw.note.slice(0, 200) : "").lastInsertRowid);
  audit(userActor(u), "price_table.create", "price_table", id, { name });
  return get<PriceTable>("SELECT * FROM price_tables WHERE id = ?", id)!;
}

/** Preço do item na tabela: o específico, ou o preço base quando a tabela não o define. */
export function priceFor(tableId: number | null, itemId: number): number {
  const base = get<{ base_price_cents: number }>("SELECT base_price_cents FROM catalog_items WHERE id = ?", itemId)?.base_price_cents;
  if (base === undefined) throw notFound("Item");
  if (!tableId) return base;
  return get<{ price_cents: number }>("SELECT price_cents FROM price_table_items WHERE table_id = ? AND item_id = ?", tableId, itemId)?.price_cents ?? base;
}

export function setTablePrices(u: User, tableId: number, prices: Record<string, number | null>) {
  requireOwner(u);
  if (!get("SELECT 1 FROM price_tables WHERE id = ?", tableId)) throw notFound("Tabela de preço");
  tx(() => {
    for (const [itemId, value] of Object.entries(prices)) {
      if (!get("SELECT 1 FROM catalog_items WHERE id = ?", Number(itemId))) throw notFound("Item");
      if (value === null) run("DELETE FROM price_table_items WHERE table_id = ? AND item_id = ?", tableId, Number(itemId));
      else {
        const c = cents.safeParse(value);
        if (!c.success) throw fail(c.error);
        run("INSERT INTO price_table_items (table_id, item_id, price_cents) VALUES (?,?,?) ON CONFLICT(table_id, item_id) DO UPDATE SET price_cents = excluded.price_cents", tableId, Number(itemId), c.data);
      }
    }
    audit(userActor(u), "price_table.prices", "price_table", tableId, { itens: Object.keys(prices).length });
  });
}

export function tablePrices(tableId: number): Record<number, number> {
  return Object.fromEntries(all<{ item_id: number; price_cents: number }>("SELECT item_id, price_cents FROM price_table_items WHERE table_id = ?", tableId).map((r) => [r.item_id, r.price_cents]));
}

// ---- modelos de proposta ----

export interface Template {
  id: number;
  name: string;
  description: string;
  content: string;
  created_by: number;
}
export type TemplateContent = Pick<Proposal, "title" | "intro" | "items" | "deadline" | "downPaymentPercent" | "terms" | "validDays" | "currency">;

export const listTemplates = () => all<Template>("SELECT * FROM templates ORDER BY name COLLATE NOCASE");

export function templateContent(id: number): TemplateContent {
  const t = get<Template>("SELECT * FROM templates WHERE id = ?", id);
  if (!t) throw notFound("Modelo");
  return JSON.parse(t.content) as TemplateContent;
}

/** O modelo guarda os campos reutilizáveis de uma proposta válida (emissor e cliente entram na criação). */
export function saveTemplate(u: User, raw: { id?: number; name?: unknown; description?: unknown; content?: unknown }): Template {
  requireOwner(u);
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name || name.length > 60) throw new AppError("invalid", 400, "Informe o nome do modelo (até 60 caracteres).", { name: "Informe o nome." });
  const c = (raw.content ?? {}) as Record<string, unknown>;
  const probe = validateProposal({
    number: "MODELO", issuedOn: "2026-01-01", palette: "paper",
    issuer: { name: "x", email: "x@x.co", phone: "", taxId: "" }, client: { name: "x", contact: "", email: "" },
    ...c,
  });
  if (!probe.ok) throw new AppError("invalid", 400, "O conteúdo do modelo não é válido. Revise título, itens e condições.", probe.errors);
  const d = probe.data;
  const content: TemplateContent = { title: d.title, intro: d.intro, items: d.items, deadline: d.deadline, downPaymentPercent: d.downPaymentPercent, terms: d.terms, validDays: d.validDays, currency: d.currency };
  const description = typeof raw.description === "string" ? raw.description.slice(0, 200) : "";
  const clash = get<{ id: number }>("SELECT id FROM templates WHERE name = ?", name);
  if (clash && clash.id !== raw.id) throw new AppError("name_taken", 409, "Já existe um modelo com este nome.", { name: "Nome já usado." });
  let id = raw.id;
  if (id) {
    if (!get("SELECT 1 FROM templates WHERE id = ?", id)) throw notFound("Modelo");
    run("UPDATE templates SET name=?, description=?, content=? WHERE id=?", name, description, JSON.stringify(content), id);
  } else {
    id = Number(run("INSERT INTO templates (name, description, content, created_by, created_at) VALUES (?,?,?,?,?)", name, description, JSON.stringify(content), u.id, nowIso()).lastInsertRowid);
  }
  audit(userActor(u), raw.id ? "template.update" : "template.create", "template", id, { name });
  return get<Template>("SELECT * FROM templates WHERE id = ?", id)!;
}

export function deleteTemplate(u: User, id: number) {
  requireOwner(u);
  if (!get("SELECT 1 FROM templates WHERE id = ?", id)) throw notFound("Modelo");
  run("DELETE FROM templates WHERE id = ?", id);
  audit(userActor(u), "template.delete", "template", id);
}

import { clock, hashPassword, nowIso } from "./core";
import { audit, SYSTEM } from "./audit";
import { createItem, createPriceTable, saveTemplate, setTablePrices, type CatalogItem } from "./catalog";
import { createClient } from "./clients";
import { all, db, get, run, tx } from "./db";
import { acceptProposal, declineProposal, trackOpen, trackProgress, type Ctx } from "./public";
import { createProposal, expireDue, saveProposal, sendProposal, type ProposalRow } from "./proposals";
import { saveCompany } from "./settings";
import type { User } from "./auth";
import type { Proposal } from "@/lib/proposal";

const DAY = 86_400_000;
export const DEMO_OWNER = "marina@exemplo.com.br";
export const DEMO_SELLER = "rafael@exemplo.com.br";
const demoPassword = () => process.env.DEMO_PASSWORD ?? "proposta-demo-2026";

/** Executa `fn` com o relógio do app deslocado `daysAgo` dias (o seed conta uma história com datas coerentes). */
async function at<T>(daysAgo: number, fn: () => Promise<T> | T, hours = 10): Promise<T> {
  const real = clock.now;
  const base = real();
  const t = new Date(base.getTime() - daysAgo * DAY);
  t.setUTCHours(hours, 0, 0, 0);
  clock.now = () => t;
  try {
    return await fn();
  } finally {
    clock.now = real;
  }
}

const ctx = (n: number): Ctx => ({ ip: `203.0.113.${n}`, ua: "Mozilla/5.0 (demo)", dnt: false });
const BASE = "http://localhost:3000";

export function wipe() {
  tx(() => {
    for (const t of [
      "follow_up_log", "outbox", "audit_log", "acceptances", "view_sections", "views", "proposal_versions", "proposals",
      "templates", "price_table_items", "price_tables", "catalog_items", "clients", "password_resets", "sessions", "users", "ai_usage", "job_state",
    ])
      db().exec(`DELETE FROM ${t}`);
  });
}

export const hasUsers = () => (get<{ c: number }>("SELECT COUNT(*) c FROM users")?.c ?? 0) > 0;

/** Primeiro uso: popula o demo (a menos que SEED_DEMO=0). Chamado na subida do servidor. */
export async function ensureSeed() {
  if (process.env.SEED_DEMO === "0" || hasUsers()) return;
  await seedDemo();
}

export async function seedDemo(opts: { reset?: boolean } = {}) {
  if (opts.reset) wipe();
  const pw = await hashPassword(demoPassword());
  const mk = (email: string, name: string, role: string) => Number(run("INSERT INTO users (email, name, password_hash, role, created_at) VALUES (?,?,?,?,?)", email, name, pw, role, nowIso()).lastInsertRowid);
  mk(DEMO_OWNER, "Marina Prado", "owner");
  mk(DEMO_SELLER, "Rafael Teixeira", "seller");
  const byEmail = (email: string) => get<User>("SELECT id, email, name, role, active FROM users WHERE email = ?", email)!;
  const marina = byEmail(DEMO_OWNER);
  const rafael = byEmail(DEMO_SELLER);

  saveCompany({ name: "Estúdio Prumo", email: "contato@exemplo.com.br", phone: "+55 11 5550-0100", taxId: "", palette: "paper" });

  const cat = (sku: string, name: string, unit: string, price: number, description = "") => createItem(marina, { sku, name, unit, description, base_price_cents: price * 100 });
  const items: Record<string, CatalogItem> = {
    DSC: cat("DSC-01", "Descoberta e estrutura de conteúdo", "oficina", 2400, "Uma oficina e o mapa do site aprovado antes do design"),
    IDV: cat("IDV-01", "Identidade visual aplicada à web", "projeto", 3600, "Tipografia, cor e assinatura do logo; sem logo novo"),
    SIT: cat("SIT-01", "Página do site", "página", 1800, "Responsiva, com conteúdo fornecido pelo cliente"),
    CAR: cat("CAR-01", "Cardápio digital editável", "projeto", 3000, "Planilha como base; a equipe edita preços e pratos"),
    HOS: cat("HOS-01", "Hospedagem e publicação", "projeto", 1200, "Domínio, e-mail e estatísticas sem cookies"),
    SEO: cat("SEO-01", "Pacote de SEO local", "pacote", 1500, "Ficha no Google, marcação estruturada e 10 palavras-chave"),
    FOT: cat("FOT-01", "Sessão de fotos de produto", "sessão", 2200, "Até 25 fotos tratadas"),
    RED: cat("RED-01", "Redação de textos", "página", 350, "Texto final por página, uma rodada de ajustes"),
    TRE: cat("TRE-01", "Treinamento da equipe", "hora", 300, "Gravação incluída"),
    MNT: cat("MNT-01", "Manutenção mensal", "mês", 450, "Atualizações, backup e até 3 h de ajustes"),
  };
  const parceiros = createPriceTable(marina, { name: "Parceiros (-10%)", note: "Agências e indicações recorrentes" });
  const recorrente = createPriceTable(marina, { name: "Contrato recorrente", note: "Manutenção com desconto para 12 meses" });
  createPriceTable(marina, { name: "Padrão", note: "Preço de tabela, sem ajuste" });
  setTablePrices(marina, parceiros.id, Object.fromEntries(Object.values(items).map((i) => [String(i.id), Math.round(i.base_price_cents * 0.9)])));
  setTablePrices(marina, recorrente.id, { [String(items.MNT!.id)]: 38000 });

  const line = (key: string, quantity = 1, extra: Partial<Proposal["items"][number]> = {}, tableId: number | null = null) => {
    const it = items[key]!;
    const price = tableId === parceiros.id ? Math.round(it.base_price_cents * 0.9) : it.base_price_cents;
    return { description: it.name, details: it.description, quantity, unitPrice: price / 100, ...extra };
  };

  saveTemplate(marina, {
    name: "Site institucional",
    description: "Site de até 5 páginas com identidade aplicada e publicação",
    content: {
      title: "Site institucional",
      intro: "Um site claro e rápido que apresenta a empresa, explica o que ela faz e leva o visitante ao contato em dois toques no celular.",
      items: [line("DSC"), line("IDV"), line("SIT", 4), line("HOS"), line("SEO", 1, { optional: true }), line("MNT", 6, { optional: true })],
      deadline: "Seis semanas a partir da entrada, com uma rodada de ajustes por etapa.",
      downPaymentPercent: 40,
      terms: ["A entrada de 40% inicia o trabalho; o saldo vence na entrega.", "O cliente envia textos e fotos até o fim da segunda semana.", "Arquivos-fonte e domínio são transferidos após o pagamento final."],
      validDays: 15,
      currency: "BRL",
    },
  });
  saveTemplate(marina, {
    name: "Cardápio digital",
    description: "Cardápio editável pela equipe, com QR code para as mesas",
    content: {
      title: "Cardápio digital",
      intro: "Um cardápio que a equipe atualiza sozinha: preço e prato mudam em minutos, sem pedir ao desenvolvedor e sem reimprimir nada.",
      items: [line("CAR"), line("HOS"), line("FOT", 1, { optional: true }), line("TRE", 2)],
      deadline: "Três semanas a partir da entrada.",
      downPaymentPercent: 50,
      terms: ["A entrada de 50% inicia o trabalho; o saldo vence na publicação.", "As fotos e a lista de pratos são enviadas pelo cliente na primeira semana."],
      validDays: 10,
      currency: "BRL",
    },
  });

  const client = (u: User, name: string, contact: string, email: string, notes = "") => createClient(u, { name, contact, email, phone: "", notes });
  const horizonte = client(rafael, "Ateliê Horizonte", "Marina Duarte", "marina@exemplo.com.br", "Indicação da Padaria Trigo & Sal");
  const clinica = client(rafael, "Clínica Vila Nova", "Dr. Paulo Ribeiro", "paulo@exemplo.com.br");
  const padaria = client(rafael, "Padaria Trigo & Sal", "Helena Costa", "helena@exemplo.com.br");
  const pilates = client(marina, "Studio Olívia Pilates", "Olívia Bastos", "olivia@exemplo.com.br");
  const aurora = client(marina, "Casa Aurora Decoração", "Beatriz Lemos", "beatriz@exemplo.com.br");
  const lima = client(marina, "Lima & Assis Advocacia", "Ricardo Lima", "ricardo@exemplo.com.br");
  const helena = client(marina, "Consultório Dra. Helena Moraes", "Helena Moraes", "dra.helena@exemplo.com.br");

  const tplId = (name: string) => get<{ id: number }>("SELECT id FROM templates WHERE name = ?", name)!.id;
  const draft = async (u: User, c: { id: number }, days: number, tpl: string | null, tweak: (p: Proposal) => Proposal, table: number | null = null) =>
    at(days, () => {
      const row = createProposal(u, { clientId: c.id, templateId: tpl ? tplId(tpl) : null, priceTableId: table });
      const v = JSON.parse(get<{ content: string }>("SELECT content FROM proposal_versions WHERE proposal_id = ? AND version = ?", row.id, 1)!.content) as Proposal;
      saveProposal(u, row.id, { content: tweak(v) });
      return row;
    });
  const send = (u: User, row: ProposalRow, days: number) => at(days, () => sendProposal(u, row.id, BASE));
  const view = async (row: ProposalRow, days: number, n: number, sections: Record<string, number>, hours = 11) =>
    at(days, async () => {
      const t = get<{ public_token: string }>("SELECT public_token FROM proposals WHERE id = ?", row.id)!.public_token;
      const o = await trackOpen(t, ctx(n));
      if (o) trackProgress(t, o.viewId, sections, ctx(n));
    }, hours);
  const tokenOf = (row: ProposalRow) => get<{ public_token: string }>("SELECT public_token FROM proposals WHERE id = ?", row.id)!.public_token;

  // 1. Aceita, com opcional escolhido
  const p1 = await draft(rafael, horizonte, 21, "Site institucional", (p) => ({ ...p, title: "Site e cardápio digital", intro: "Um site de quatro páginas para o ateliê, com um cardápio digital que a equipe atualiza sem depender de desenvolvedor. Quem chega pelo celular encontra cardápio, endereço e horário em dois toques." }));
  await send(rafael, p1, 20);
  await view(p1, 19, 11, { resumo: 24_000, escopo: 41_000, opcionais: 18_000, prazo: 9_000, condicoes: 12_000 });
  const j1 = JSON.parse(get<{ content: string }>("SELECT content FROM proposal_versions WHERE proposal_id = ? AND version = 1", p1.id)!.content) as Proposal;
  await at(17, () => acceptProposal(tokenOf(p1), { name: "Marina Duarte", email: "marina@exemplo.com.br", selectedIds: [j1.items.find((i) => i.description.startsWith("Pacote de SEO"))!.id!], confirm: true }, ctx(12)), 15);

  // 2. Duas versões; a segunda, mais barata, foi vista
  const p2 = await draft(rafael, clinica, 9, "Site institucional", (p) => ({ ...p, title: "Site institucional da clínica", intro: "Um site que tira a dúvida do paciente antes da ligação: especialidades, convênios aceitos, endereço e agendamento por WhatsApp." }));
  await send(rafael, p2, 9);
  await view(p2, 8, 21, { resumo: 15_000, escopo: 52_000, prazo: 6_000 });
  await at(7, () => {
    const v = JSON.parse(get<{ content: string }>("SELECT content FROM proposal_versions WHERE proposal_id = ? AND version = 1", p2.id)!.content) as Proposal;
    saveProposal(rafael, p2.id, { note: "Cliente pediu desconto no escopo: retirada a identidade visual", content: { ...v, items: v.items.filter((i) => !i.description.startsWith("Identidade")).map((i) => (i.description.startsWith("Página") ? { ...i, quantity: 5 } : i)), deadline: "Cinco semanas a partir da entrada." } });
    return sendProposal(rafael, p2.id, BASE);
  }, 9);
  await view(p2, 6, 22, { resumo: 9_000, escopo: 60_000, opcionais: 33_000, condicoes: 20_000, aceite: 14_000 });

  // 3. Enviada, ainda não aberta
  const p3 = await draft(rafael, padaria, 2, "Cardápio digital", (p) => ({ ...p, title: "Cardápio digital para a padaria" }));
  await send(rafael, p3, 2);

  // 4. Expirada (validade passou sem resposta)
  const p4 = await draft(marina, pilates, 30, "Site institucional", (p) => ({ ...p, title: "Identidade e site do studio", validDays: 10 }), parceiros.id);
  await send(marina, p4, 30);
  await view(p4, 29, 31, { resumo: 20_000, escopo: 31_000 });

  // 5. Recusada com motivo
  const p5 = await draft(marina, aurora, 14, "Site institucional", (p) => ({ ...p, title: "Catálogo online da loja", currency: "BRL" }));
  await send(marina, p5, 14);
  await view(p5, 13, 41, { resumo: 7_000, escopo: 25_000, condicoes: 5_000 });
  await at(12, () => declineProposal(tokenOf(p5), { name: "Beatriz Lemos", reason: "O orçamento do trimestre já fechou; voltamos a falar em março." }, ctx(42)), 16);

  // 6. Rascunho
  await draft(marina, lima, 1, "Site institucional", (p) => ({ ...p, title: "Landing page e SEO local", intro: "" }));

  // 7. Aceita há mais tempo
  const p7 = await draft(marina, helena, 40, "Cardápio digital", (p) => ({ ...p, title: "Site com agendamento online", items: [line("DSC"), line("SIT", 3), line("HOS"), line("MNT", 12, {}, null)] }), recorrente.id);
  await send(marina, p7, 40);
  await view(p7, 39, 51, { resumo: 30_000, escopo: 45_000, prazo: 11_000, condicoes: 14_000 });
  await at(36, () => acceptProposal(tokenOf(p7), { name: "Helena Moraes", email: "dra.helena@exemplo.com.br", selectedIds: [], confirm: true }, ctx(52)), 14);

  // 8. Enviada ontem por Rafael
  const p8 = await draft(rafael, horizonte, 1, "Cardápio digital", (p) => ({ ...p, title: "Cardápio sazonal de fim de ano", items: [line("CAR"), line("FOT", 1, { optional: true }), line("TRE", 1)] }));
  await send(rafael, p8, 1);

  await at(0, () => expireDue());
  audit(SYSTEM, "demo.seed", "system", null, { propostas: all("SELECT id FROM proposals").length });
}

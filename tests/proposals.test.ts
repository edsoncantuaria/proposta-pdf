import { describe, expect, it } from "vitest";
import { createClient } from "@/lib/server/clients";
import { createProposal, canTransition, deleteDraft, duplicateProposal, expireDue, exportProposals, getRow, listProposals, listVersions, loadVersion, saveProposal, sendProposal, diffVersions, STATUSES, TRANSITIONS } from "@/lib/server/proposals";
import { createItem, createPriceTable, listCatalog, priceFor, saveTemplate, setTablePrices } from "@/lib/server/catalog";
import { exampleProposal } from "@/lib/example";
import type { Proposal } from "@/lib/proposal";
import { freezeAt, makeUser, one, rows, useFreshDb } from "./db-helpers";

useFreshDb();

async function setup() {
  const owner = await makeUser("owner", "Marina Prado");
  const seller = await makeUser("seller", "Rafael Teixeira");
  const other = await makeUser("seller", "Ana Souza");
  const client = createClient(seller, { name: "Ateliê Horizonte", contact: "Marina Duarte", email: "marina@exemplo.com.br" });
  return { owner, seller, other, client };
}

const edit = (id: number, version: number, fn: (p: Proposal) => Proposal) => fn(loadVersion(id, version));

describe("criar e salvar", () => {
  it("cria com número sequencial, versão 1 e itens com id", async () => {
    const { seller, client } = await setup();
    freezeAt("2026-12-02T10:00:00Z");
    const a = createProposal(seller, { clientId: client.id });
    const b = createProposal(seller, { clientId: client.id });
    expect(a.number).toBe("2026-0001");
    expect(b.number).toBe("2026-0002");
    expect(a.status).toBe("rascunho");
    expect(loadVersion(a.id, 1).items[0]!.id).toMatch(/^[a-f0-9]{8}$/);
  });

  it("rascunho salva no lugar (continua na versão 1); idêntico não cria nada", async () => {
    const { seller, client } = await setup();
    const p = createProposal(seller, { clientId: client.id });
    const c = edit(p.id, 1, (x) => ({ ...x, title: "Novo título", items: [{ ...x.items[0]!, unitPrice: 100 }] }));
    const r = saveProposal(seller, p.id, { content: c });
    expect(r).toMatchObject({ version: 1, created: false });
    expect(listVersions(p.id)).toHaveLength(1);
    expect(getRow(seller, p.id).amount_cents).toBe(10000);
    expect(saveProposal(seller, p.id, { content: c }).created).toBe(false);
  });

  it("validação: erros por campo e nada gravado", async () => {
    const { seller, client } = await setup();
    const p = createProposal(seller, { clientId: client.id });
    const bad = edit(p.id, 1, (x) => ({ ...x, title: "", items: [] }));
    await expect(Promise.resolve().then(() => saveProposal(seller, p.id, { content: bad }))).rejects.toMatchObject({ status: 400, fields: expect.objectContaining({ title: "required" }) });
    expect(getRow(seller, p.id).title).not.toBe("");
  });

  it("número não pode ser trocado pelo cliente da API", async () => {
    const { seller, client } = await setup();
    const p = createProposal(seller, { clientId: client.id });
    saveProposal(seller, p.id, { content: { ...loadVersion(p.id, 1), number: "HACK-1", title: "Outro" } });
    expect(loadVersion(p.id, 1).number).toBe(p.number);
  });
});

describe("envio e versões", () => {
  it("enviar trava a versão; editar depois abre a versão 2 e mantém a 1 intacta", async () => {
    const { seller, client } = await setup();
    freezeAt("2026-12-02T10:00:00Z");
    const p = createProposal(seller, { clientId: client.id });
    saveProposal(seller, p.id, { content: edit(p.id, 1, (x) => ({ ...x, items: [{ ...x.items[0]!, unitPrice: 500 }] })) });
    const sent = await sendProposal(seller, p.id, "http://app.test");
    expect(sent.row.status).toBe("enviada");
    expect(sent.link).toBe(`http://app.test/p/${p.public_token}`);
    expect(sent.emailed).toBe(true);
    const v1 = loadVersion(p.id, 1);
    const r = saveProposal(seller, p.id, { note: "ajuste de preço", content: edit(p.id, 1, (x) => ({ ...x, items: [{ ...x.items[0]!, unitPrice: 450 }] })) });
    expect(r).toMatchObject({ version: 2, created: true });
    expect(loadVersion(p.id, 1)).toEqual(v1);
    expect(getRow(seller, p.id)).toMatchObject({ current_version: 2, sent_version: 1, status: "enviada" });
    const d = diffVersions(seller, p.id, 1, 2);
    expect(d.items[0]).toMatchObject({ kind: "changed" });
    expect(d.total.delta).toBe(-5000);
    await sendProposal(seller, p.id, "http://app.test");
    expect(getRow(seller, p.id)).toMatchObject({ sent_version: 2, status: "enviada" });
    expect(listVersions(p.id).map((v) => [v.version, v.locked])).toEqual([[2, 1], [1, 1]]);
  });

  it("recusa enviar com total zerado, validade vencida ou campos inválidos", async () => {
    const { seller, client } = await setup();
    freezeAt("2026-12-02T10:00:00Z");
    const p = createProposal(seller, { clientId: client.id });
    await expect(sendProposal(seller, p.id, "http://x")).rejects.toMatchObject({ code: "no_value" });
    saveProposal(seller, p.id, { content: edit(p.id, 1, (x) => ({ ...x, issuedOn: "2026-10-01", validDays: 10, items: [{ ...x.items[0]!, unitPrice: 10 }] })) });
    await expect(sendProposal(seller, p.id, "http://x")).rejects.toMatchObject({ code: "validity_passed" });
    expect(getRow(seller, p.id).status).toBe("rascunho");
  });

  it("sem e-mail do cliente: envia mesmo assim e avisa que não houve e-mail", async () => {
    const { seller } = await setup();
    const c = createClient(seller, { name: "Sem Email Ltda" });
    const p = createProposal(seller, { clientId: c.id });
    saveProposal(seller, p.id, { content: edit(p.id, 1, (x) => ({ ...x, items: [{ ...x.items[0]!, unitPrice: 10 }] })) });
    const r = await sendProposal(seller, p.id, "http://x");
    expect(r.emailed).toBe(false);
    expect(rows("SELECT * FROM outbox")).toHaveLength(0);
  });

  it("só rascunho nunca enviado pode ser excluído", async () => {
    const { seller, client } = await setup();
    const p = createProposal(seller, { clientId: client.id });
    saveProposal(seller, p.id, { content: edit(p.id, 1, (x) => ({ ...x, items: [{ ...x.items[0]!, unitPrice: 10 }] })) });
    const q = createProposal(seller, { clientId: client.id });
    deleteDraft(seller, q.id);
    expect(rows("SELECT id FROM proposals WHERE id = ?", q.id)).toHaveLength(0);
    await sendProposal(seller, p.id, "http://x");
    expect(() => deleteDraft(seller, p.id)).toThrowError(/rascunhos/);
  });

  it("duplicar cria rascunho novo com a mesma proposta e data de hoje", async () => {
    const { seller, client } = await setup();
    freezeAt("2026-12-02T10:00:00Z");
    const p = createProposal(seller, { clientId: client.id });
    freezeAt("2026-12-20T10:00:00Z");
    const d = duplicateProposal(seller, p.id);
    expect(d.id).not.toBe(p.id);
    expect(d.status).toBe("rascunho");
    expect(loadVersion(d.id, 1).issuedOn).toBe("2026-12-20");
  });
});

describe("máquina de status", () => {
  it("transições válidas e terminais", () => {
    expect(canTransition("rascunho", "enviada")).toBe(true);
    expect(canTransition("rascunho", "aceita")).toBe(false);
    expect(canTransition("aceita", "enviada")).toBe(false);
    expect(canTransition("recusada", "vista")).toBe(false);
    expect(canTransition("expirada", "enviada")).toBe(true);
    expect(Object.keys(TRANSITIONS).sort()).toEqual([...STATUSES].sort());
  });

  it("expira o que passou da validade e permite reenviar depois de ajustar", async () => {
    const { seller, client } = await setup();
    freezeAt("2026-12-02T10:00:00Z");
    const p = createProposal(seller, { clientId: client.id });
    saveProposal(seller, p.id, { content: edit(p.id, 1, (x) => ({ ...x, validDays: 5, items: [{ ...x.items[0]!, unitPrice: 10 }] })) });
    await sendProposal(seller, p.id, "http://x");
    freezeAt("2026-12-07T10:00:00Z");
    expect(expireDue()).toBe(0);
    freezeAt("2026-12-08T10:00:00Z");
    expect(expireDue()).toBe(1);
    expect(getRow(seller, p.id).status).toBe("expirada");
    expect(expireDue()).toBe(0);
    saveProposal(seller, p.id, { content: edit(p.id, 1, (x) => ({ ...x, issuedOn: "2026-12-08", validDays: 10 })) });
    await sendProposal(seller, p.id, "http://x");
    expect(getRow(seller, p.id).status).toBe("enviada");
  });
});

describe("autorização por recurso", () => {
  it("vendedor não vê nem edita proposta de outro; dono vê tudo", async () => {
    const { owner, seller, other, client } = await setup();
    const p = createProposal(seller, { clientId: client.id });
    expect(() => getRow(other, p.id)).toThrowError(/não encontrada/);
    expect(() => saveProposal(other, p.id, { content: loadVersion(p.id, 1) })).toThrowError(/não encontrada/);
    expect(() => createProposal(other, { clientId: client.id })).toThrowError(/não encontrado/);
    expect(getRow(owner, p.id).id).toBe(p.id);
    expect(listProposals(other, {}).total).toBe(0);
    expect(listProposals(owner, {}).total).toBe(1);
  });
});

describe("busca, filtros, ordenação, paginação, export", () => {
  it("filtra por texto, status, cliente e período; pagina e conta por status", async () => {
    const { owner, seller, client } = await setup();
    const c2 = createClient(seller, { name: "Padaria Trigo & Sal" });
    for (let i = 0; i < 7; i++) {
      freezeAt(`2026-11-${String(10 + i).padStart(2, "0")}T10:00:00Z`);
      const p = createProposal(seller, { clientId: i % 2 ? c2.id : client.id });
      saveProposal(seller, p.id, { content: edit(p.id, 1, (x) => ({ ...x, title: `Projeto ${i}`, items: [{ ...x.items[0]!, unitPrice: 100 * (i + 1) }] })) });
      if (i < 3) await sendProposal(seller, p.id, "http://x");
    }
    const all = listProposals(owner, { pageSize: 3 });
    expect(all).toMatchObject({ total: 7, pages: 3, page: 1 });
    expect(all.items).toHaveLength(3);
    expect(listProposals(owner, { pageSize: 3, page: 3 }).items).toHaveLength(1);
    expect(all.counts).toMatchObject({ rascunho: 4, enviada: 3 });
    expect(listProposals(owner, { status: "enviada" }).total).toBe(3);
    expect(listProposals(owner, { q: "Trigo" }).total).toBe(3);
    expect(listProposals(owner, { q: "projeto 5" }).total).toBe(1);
    expect(listProposals(owner, { clientId: client.id }).total).toBe(4);
    expect(listProposals(owner, { from: "2026-11-12", to: "2026-11-14" }).total).toBe(3);
    expect(listProposals(owner, { sort: "amount", dir: "asc" }).items[0]!.title).toBe("Projeto 0");
    expect(listProposals(owner, { q: "%" }).total).toBe(0); // curingas do LIKE são literais
    expect(exportProposals(owner, { status: "enviada" })).toHaveLength(3);
    expect(listProposals(owner, { sort: "amount; DROP TABLE proposals", dir: "x" }).total).toBe(7); // ordenação só por lista branca
  });
});

describe("catálogo e tabelas de preço", () => {
  it("preço da tabela, com fallback para o preço base; só o dono escreve", async () => {
    const owner = await makeUser("owner", "Marina Prado");
    const seller = await makeUser("seller", "Rafael Teixeira");
    await expect(Promise.resolve().then(() => createItem(seller, { sku: "X-1", name: "X", base_price_cents: 100 }))).rejects.toMatchObject({ status: 403 });
    const a = createItem(owner, { sku: "SIT-01", name: "Página", base_price_cents: 180000 });
    const b = createItem(owner, { sku: "HOS-01", name: "Hospedagem", base_price_cents: 120000 });
    expect(() => createItem(owner, { sku: "sit-01", name: "Dup", base_price_cents: 1 })).toThrowError(/Já existe/);
    expect(() => createItem(owner, { sku: "NEG", name: "Neg", base_price_cents: -1 })).toThrowError();
    const t = createPriceTable(owner, { name: "Parceiros" });
    setTablePrices(owner, t.id, { [a.id]: 162000 });
    expect(priceFor(t.id, a.id)).toBe(162000);
    expect(priceFor(t.id, b.id)).toBe(120000);
    expect(priceFor(null, a.id)).toBe(180000);
    expect(listCatalog({ q: "hosp" }).items).toHaveLength(1);
  });
});

describe("modelos", () => {
  it("criam propostas com o conteúdo do modelo", async () => {
    const { owner, seller, client } = await setup();
    const ex = exampleProposal("pt");
    const t = saveTemplate(owner, { name: "Site", content: { title: "Site modelo", intro: "x", items: ex.items, deadline: "4 semanas", downPaymentPercent: 30, terms: ["a"], validDays: 20, currency: "BRL" } });
    const p = createProposal(seller, { clientId: client.id, templateId: t.id });
    const c = loadVersion(p.id, 1);
    expect(c).toMatchObject({ title: "Site modelo", validDays: 20, downPaymentPercent: 30 });
    expect(c.client.name).toBe("Ateliê Horizonte");
    expect(one<{ amount_cents: number }>("SELECT amount_cents FROM proposals WHERE id = ?", p.id).amount_cents).toBeGreaterThan(0);
    expect(() => saveTemplate(seller, { name: "x", content: {} })).toThrowError(/permissão/);
    expect(() => saveTemplate(owner, { name: "Ruim", content: { title: "" } })).toThrowError(/não é válido/);
  });
});

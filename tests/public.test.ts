import { describe, expect, it } from "vitest";
import { createClient } from "@/lib/server/clients";
import { createProposal, getRow, loadVersion, saveProposal, sendProposal, viewSummaries } from "@/lib/server/proposals";
import { acceptProposal, declineProposal, documentHash, getPublic, sectionTotals, trackOpen, trackProgress, verifyAcceptance, type Ctx } from "@/lib/server/public";
import { renderRowPdf } from "@/lib/server/documents";
import { verifyAuditChain } from "@/lib/server/audit";
import { run } from "@/lib/server/db";
import type { Proposal } from "@/lib/proposal";
import { freezeAt, makeUser, one, rows, useFreshDb } from "./db-helpers";

useFreshDb();

const ctx = (ip = "203.0.113.9", dnt = false): Ctx => ({ ip, ua: "Mozilla/5.0 teste", dnt });

async function sent() {
  const seller = await makeUser("seller", "Rafael Teixeira");
  const client = createClient(seller, { name: "Ateliê Horizonte", contact: "Marina Duarte", email: "marina@exemplo.com.br" });
  freezeAt("2026-12-02T10:00:00Z");
  const p = createProposal(seller, { clientId: client.id });
  const base = loadVersion(p.id, 1);
  const items = [
    { ...base.items[0]!, id: "base0001", description: "Site de 4 páginas", unitPrice: 1000, quantity: 1 },
    { id: "opc00001", optional: true, description: "SEO local", details: "", unitPrice: 300, quantity: 1 },
    { id: "opc00002", optional: true, description: "Fotos", details: "", unitPrice: 200, quantity: 2 },
  ];
  saveProposal(seller, p.id, { content: { ...base, items, downPaymentPercent: 50 } satisfies Proposal });
  await sendProposal(seller, p.id, "http://app.test");
  return { seller, p: getRow(seller, p.id), token: p.public_token };
}

describe("página pública", () => {
  it("rascunho e token inexistente são indistinguíveis (null)", async () => {
    const seller = await makeUser("seller", "Rafael Teixeira");
    const client = createClient(seller, { name: "X" });
    const p = createProposal(seller, { clientId: client.id });
    expect(getPublic(p.public_token)).toBeNull();
    expect(getPublic("token-que-nao-existe")).toBeNull();
    expect(await trackOpen(p.public_token, ctx())).toBeNull();
  });

  it("serve a versão enviada, não o rascunho seguinte", async () => {
    const { seller, p, token } = await sent();
    saveProposal(seller, p.id, { content: { ...loadVersion(p.id, 1), title: "Título novo, ainda não enviado" } });
    expect(getPublic(token)!.content.title).not.toBe("Título novo, ainda não enviado");
    expect(getPublic(token)!.version).toBe(1);
  });
});

describe("rastreio de abertura e tempo por seção", () => {
  it("primeira abertura move enviada → vista, avisa o vendedor e audita", async () => {
    const { seller, p, token } = await sent();
    freezeAt("2026-12-03T09:00:00Z");
    const o = await trackOpen(token, ctx());
    expect(o?.tracked).toBe(true);
    expect(getRow(seller, p.id)).toMatchObject({ status: "vista", first_viewed_at: "2026-12-03T09:00:00.000Z" });
    expect(one<{ subject: string }>("SELECT subject FROM outbox WHERE kind = 'notify_view'").subject).toContain("Abriram");
    expect(rows("SELECT * FROM audit_log WHERE action = 'proposal.viewed'")).toHaveLength(1);
  });

  it("recarregar em 30 min reaproveita a leitura; outro visitante cria outra", async () => {
    const { token } = await sent();
    const a = await trackOpen(token, ctx("203.0.113.9"));
    const b = await trackOpen(token, ctx("203.0.113.9"));
    const c = await trackOpen(token, ctx("198.51.100.4"));
    expect(b!.viewId).toBe(a!.viewId);
    expect(c!.viewId).not.toBe(a!.viewId);
    expect(rows("SELECT * FROM views")).toHaveLength(2);
    expect(rows("SELECT * FROM outbox WHERE kind = 'notify_view'")).toHaveLength(1);
  });

  it("soma tempo por seção, ignora seção inventada e limita o lote a 60 s", async () => {
    const { p, token } = await sent();
    const o = (await trackOpen(token, ctx()))!;
    trackProgress(token, o.viewId, { resumo: 12_000, escopo: 5_000, hack: 99_999, aceite: 9_999_999 }, ctx());
    trackProgress(token, o.viewId, { resumo: 3_000, escopo: -10 }, ctx());
    expect(sectionTotals(p.id)).toMatchObject({ resumo: { ms: 15_000, views: 1 }, escopo: { ms: 5_000 }, aceite: { ms: 60_000 } });
    expect(sectionTotals(p.id)).not.toHaveProperty("hack");
    expect(viewSummaries(p.id)[0]!.total_ms).toBe(80_000);
  });

  it("limita o total por leitura a 4 horas", async () => {
    const { token } = await sent();
    const o = (await trackOpen(token, ctx()))!;
    for (let i = 0; i < 250; i++) {
      try {
        trackProgress(token, o.viewId, { resumo: 60_000 }, ctx(`198.51.100.${i % 200}`));
      } catch {
        /* o limite por leitura também atua */
      }
    }
    expect(one<{ total_ms: number }>("SELECT total_ms FROM views").total_ms).toBeLessThanOrEqual(4 * 3_600_000);
  });

  it("privacidade: só IP truncado e hash com segredo; nunca o IP completo nem o user-agent", async () => {
    const { token } = await sent();
    await trackOpen(token, ctx("203.0.113.77"));
    const v = one<Record<string, unknown>>("SELECT * FROM views");
    expect(v.ip_trunc).toBe("203.0.113.0");
    expect(v.viewer_hash).toMatch(/^[0-9a-f]{16}$/);
    const dump = JSON.stringify(rows("SELECT * FROM views")) + JSON.stringify(rows("SELECT * FROM audit_log"));
    expect(dump).not.toContain("203.0.113.77");
    expect(dump).not.toContain("Mozilla");
  });

  it("DNT/GPC: conta a abertura, mas sem hash, sem IP e sem tempo por seção", async () => {
    const { p, token } = await sent();
    const o = (await trackOpen(token, ctx("203.0.113.5", true)))!;
    expect(o.tracked).toBe(false);
    trackProgress(token, o.viewId, { resumo: 10_000 }, ctx("203.0.113.5", true));
    const v = one<Record<string, unknown>>("SELECT * FROM views");
    expect(v).toMatchObject({ viewer_hash: null, ip_trunc: null, tracked: 0, total_ms: 0 });
    expect(sectionTotals(p.id)).toEqual({});
    expect(getRow(await makeUser("owner", "Dono"), p.id).status).toBe("vista");
  });

  it("view id de outra proposta não é aceito", async () => {
    const { token } = await sent();
    expect(trackProgress(token, "inexistente", { resumo: 1000 }, ctx()).accepted).toBe(false);
  });
});

describe("aceite com opcionais e trilha auditável", () => {
  it("total recalcula com os opcionais escolhidos e grava hash, data e IP hash", async () => {
    const { seller, p, token } = await sent();
    freezeAt("2026-12-04T15:30:00Z");
    const r = await acceptProposal(token, { name: "Marina Duarte", email: "marina@exemplo.com.br", selectedIds: ["opc00001", "opc00002"], confirm: true }, ctx("203.0.113.31"));
    // 1000 + 300 + 2×200 = 1700
    expect(r.acceptance.total_cents).toBe(170000);
    expect(r.acceptance.created_at).toBe("2026-12-04T15:30:00.000Z");
    expect(r.acceptance.ip_trunc).toBe("203.0.113.0");
    expect(r.acceptance.ip_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(r.acceptance.ip_hash).not.toContain("203");
    expect(getRow(seller, p.id)).toMatchObject({ status: "aceita", amount_cents: 170000 });
    const content = loadVersion(p.id, 1);
    expect(r.acceptance.doc_hash).toBe(documentHash(content, ["opc00001", "opc00002"], 170000));
    expect(verifyAcceptance(p.id)).toMatchObject({ ok: true });
    expect(rows("SELECT * FROM outbox WHERE kind IN ('receipt','notify_accept')")).toHaveLength(2);
    expect(getPublic(token)!.decision).toMatchObject({ decision: "aceita", name: "Marina Duarte", totalCents: 170000 });
  });

  it("sem opcionais, o total é só o obrigatório; opcional que não existe é recusado", async () => {
    const { token } = await sent();
    await expect(acceptProposal(token, { name: "Marina Duarte", selectedIds: ["base0001"], confirm: true }, ctx())).rejects.toMatchObject({ code: "invalid_selection" });
    await expect(acceptProposal(token, { name: "Marina Duarte", selectedIds: ["nao-existe"], confirm: true }, ctx())).rejects.toMatchObject({ code: "invalid_selection" });
    const r = await acceptProposal(token, { name: "Marina Duarte", selectedIds: [], confirm: true }, ctx());
    expect(r.acceptance.total_cents).toBe(100000);
  });

  it("exige nome e a confirmação marcada", async () => {
    const { token } = await sent();
    await expect(acceptProposal(token, { name: "M", confirm: true }, ctx())).rejects.toMatchObject({ status: 400 });
    await expect(acceptProposal(token, { name: "Marina Duarte", confirm: false }, ctx())).rejects.toMatchObject({ fields: expect.objectContaining({ confirm: expect.any(String) }) });
  });

  it("idempotente: aceitar de novo devolve o mesmo registro, sem duplicar", async () => {
    const { token } = await sent();
    const a = await acceptProposal(token, { name: "Marina Duarte", selectedIds: ["opc00001"], confirm: true }, ctx());
    const b = await acceptProposal(token, { name: "Outro Nome", selectedIds: [], confirm: true }, ctx("198.51.100.9"));
    expect(b.already).toBe(true);
    expect(b.acceptance.id).toBe(a.acceptance.id);
    expect(b.acceptance.doc_hash).toBe(a.acceptance.doc_hash);
    expect(rows("SELECT * FROM acceptances")).toHaveLength(1);
  });

  it("aceites simultâneos: só um vence", async () => {
    const { token } = await sent();
    const res = await Promise.allSettled([1, 2, 3, 4].map((n) => acceptProposal(token, { name: `Pessoa ${n}`, selectedIds: [], confirm: true }, ctx(`198.51.100.${n}`))));
    expect(res.every((r) => r.status === "fulfilled")).toBe(true);
    expect(rows("SELECT * FROM acceptances")).toHaveLength(1);
    expect(rows("SELECT * FROM audit_log WHERE action = 'proposal.accepted'")).toHaveLength(1);
  });

  it("detecta adulteração da versão aceita", async () => {
    const { p, token } = await sent();
    await acceptProposal(token, { name: "Marina Duarte", selectedIds: [], confirm: true }, ctx());
    expect(verifyAcceptance(p.id)!.ok).toBe(true);
    const v = one<{ content: string }>("SELECT content FROM proposal_versions WHERE proposal_id = ?", p.id);
    run("UPDATE proposal_versions SET content = ? WHERE proposal_id = ?", v.content.replace('"unitPrice":1000', '"unitPrice":10'), p.id);
    expect(verifyAcceptance(p.id)!.ok).toBe(false);
  });

  it("recusar guarda o motivo; depois não aceita; aceita antes não recusa", async () => {
    const { seller, p, token } = await sent();
    const d = await declineProposal(token, { name: "Marina", reason: "Orçamento fechou" }, ctx());
    expect(d).toMatchObject({ decision: "recusada", reason: "Orçamento fechou" });
    expect(getRow(seller, p.id).status).toBe("recusada");
    await expect(acceptProposal(token, { name: "Marina Duarte", selectedIds: [], confirm: true }, ctx())).rejects.toMatchObject({ code: "already_declined" });
    expect((await declineProposal(token, {}, ctx())).id).toBe(d.id);
    expect(verifyAcceptance(p.id)).toBeNull();
  });

  it("proposta vencida não aceita nem recusa e mostra a data", async () => {
    const { seller, p, token } = await sent();
    freezeAt("2026-12-30T10:00:00Z");
    await expect(acceptProposal(token, { name: "Marina Duarte", selectedIds: [], confirm: true }, ctx())).rejects.toMatchObject({ code: "expired", message: expect.stringContaining("2026-12-17") });
    expect(getRow(seller, p.id).status).toBe("expirada");
    await expect(declineProposal(token, {}, ctx())).rejects.toMatchObject({ code: "not_open" });
    expect(await trackOpen(token, ctx())).toBeNull();
  });

  it("limita tentativas por IP", async () => {
    const { token } = await sent();
    for (let i = 0; i < 10; i++) await acceptProposal(token, { name: "x" }, ctx()).catch(() => null);
    await expect(acceptProposal(token, { name: "Marina Duarte", confirm: true }, ctx())).rejects.toMatchObject({ status: 429 });
  });

  it("a trilha de auditoria continua íntegra e quebra se uma linha for alterada", async () => {
    const { token } = await sent();
    await trackOpen(token, ctx());
    await acceptProposal(token, { name: "Marina Duarte", selectedIds: [], confirm: true }, ctx());
    expect(verifyAuditChain()).toMatchObject({ ok: true });
    run("UPDATE audit_log SET detail = '{}' WHERE action = 'proposal.accepted'");
    expect(verifyAuditChain().ok).toBe(false);
  });
});

describe("PDF da proposta aceita", () => {
  it("traz só os opcionais escolhidos e o carimbo com o hash", async () => {
    const { p, token } = await sent();
    const r = await acceptProposal(token, { name: "Marina Duarte", selectedIds: ["opc00001"], confirm: true }, ctx());
    const { pdf } = await renderRowPdf(getRow(await makeUser("owner", "Dono"), p.id), 1);
    const { extractText, getDocumentProxy } = await import("unpdf");
    const { text } = await extractText(await getDocumentProxy(new Uint8Array(pdf)), { mergePages: true });
    const t = text.replace(/\s+/g, " ");
    expect(t).toContain("SEO local");
    expect(t).not.toContain("Fotos");
    expect(t).toContain("Aceito pelo cliente");
    expect(t.replace(/\s/g, "")).toContain(r.acceptance.doc_hash);
  });
});

import { afterEach, describe, expect, it } from "vitest";
import { setClock } from "@/lib/clock";
import { AppError } from "@/lib/service/errors";
import * as P from "@/lib/service/proposals";
import { mkAccount, mkDb, mkProposal, sampleData } from "./helpers";

afterEach(() => setClock(null));
const code = (fn: () => unknown) => {
  try { fn(); } catch (e) { return e instanceof AppError ? e.code : `other:${(e as Error).message}`; }
  return "no-error";
};

describe("ciclo da proposta", () => {
  it("rascunho -> enviada trava a versão e gera link e hash", () => {
    const db = mkDb(); const { ws } = mkAccount(db);
    const p = mkProposal(db, ws);
    const sent = P.sendVersion(db, ws, p.id);
    expect(sent.latest.status).toBe("enviada");
    expect(sent.latest.token).toHaveLength(22); // 128 bits em base64url
    expect(sent.latest.docHash).toMatch(/^[0-9a-f]{64}$/);
    expect(sent.latest.data.snapshot?.client.name).toBe("Ateliê Horizonte");
    expect(code(() => P.updateDraft(db, ws, p.id, { data: sampleData({ title: "outro" }) }))).toBe("version_locked");
  });

  it("não envia sem cliente nem sem itens", () => {
    const db = mkDb(); const { ws } = mkAccount(db);
    const semItens = mkProposal(db, ws, { items: [] });
    expect(code(() => P.sendVersion(db, ws, semItens.id))).toBe("items_required");
    const semCliente = P.createProposal(db, ws, { data: sampleData(), locale: "pt-BR" });
    expect(code(() => P.sendVersion(db, ws, semCliente.id))).toBe("client_required");
  });

  it("editar abre v2 em rascunho; v1 continua com o próprio hash", () => {
    const db = mkDb(); const { ws } = mkAccount(db);
    const p = mkProposal(db, ws);
    const v1 = P.sendVersion(db, ws, p.id);
    const v2 = P.newVersion(db, ws, p.id);
    expect(v2.latest.version).toBe(2);
    expect(v2.latest.status).toBe("rascunho");
    expect(P.getVersion(db, ws, p.id, 1).docHash).toBe(v1.latest.docHash);
    expect(code(() => P.newVersion(db, ws, p.id))).toBe("already_draft");
  });

  it("transições inválidas dão 409", () => {
    const db = mkDb(); const { ws } = mkAccount(db);
    const p = mkProposal(db, ws);
    P.sendVersion(db, ws, p.id);
    expect(code(() => P.sendVersion(db, ws, p.id))).toBe("invalid_transition");
  });

  it("numeração por workspace é sequencial", () => {
    const db = mkDb(); const { ws } = mkAccount(db);
    expect([mkProposal(db, ws).number, mkProposal(db, ws).number, mkProposal(db, ws).number]).toEqual([1, 2, 3]);
  });
});

describe("link público", () => {
  const setup = () => {
    const db = mkDb(); const { ws } = mkAccount(db);
    const sent = P.sendVersion(db, ws, mkProposal(db, ws).id);
    return { db, ws, id: sent.id, token: sent.latest.token as string };
  };

  it("primeira abertura vira 'vista'; pré-visualizador e dono não contam", () => {
    const { db, ws, id, token } = setup();
    P.openPublic(db, token, { countView: false });
    expect(P.getProposal(db, ws, id).latest.status).toBe("enviada");
    P.openPublic(db, token, { countView: true });
    const v = P.getProposal(db, ws, id).latest;
    expect(v.status).toBe("vista");
    expect(v.viewedAt).not.toBeNull();
  });

  it("token desconhecido não revela nada", () => {
    const { db } = setup();
    expect(P.openPublic(db, "x".repeat(22), { countView: true }).kind).toBe("missing");
  });

  it("aceite registra nome, hash e é idempotente", () => {
    const { db, ws, id, token } = setup();
    const a = P.acceptPublic(db, token, { name: "Maria Souza", ip: "203.0.113.9" });
    expect(a.status).toBe("aceita");
    expect(a.docHash).toBe(P.getProposal(db, ws, id).latest.docHash);
    const again = P.acceptPublic(db, token, { name: "Outra Pessoa", ip: "198.51.100.1" });
    expect(again.acceptedAt).toBe(a.acceptedAt);
    const pub = P.openPublic(db, token, { countView: false });
    expect(pub.kind === "ok" && pub.acceptance?.name).toBe("Maria Souza");
    const ip = db.prepare("SELECT ip_hash FROM acceptances").get() as { ip_hash: string };
    expect(ip.ip_hash).not.toContain("203.0.113.9");
  });

  it("recusar guarda o motivo; depois não aceita", () => {
    const { db, token } = setup();
    expect(P.declinePublic(db, token, { reason: "Fora do orçamento" }).status).toBe("recusada");
    expect(code(() => P.acceptPublic(db, token, { name: "Maria", ip: "1.1.1.1" }))).toBe("not_open");
  });

  it("nome curto não aceita", () => {
    const { db, token } = setup();
    expect(code(() => P.acceptPublic(db, token, { name: " a ", ip: "1.1.1.1" }))).toBe("name_invalid");
  });

  it("comentário só em proposta aberta", () => {
    const { db, token } = setup();
    P.commentPublic(db, token, { author: "Maria", body: "Dá para parcelar em 4x?" });
    P.acceptPublic(db, token, { name: "Maria", ip: "1.1.1.1" });
    expect(code(() => P.commentPublic(db, token, { author: "Maria", body: "oi" }))).toBe("not_open");
  });

  it("versão antiga mostra aviso e não aceita", () => {
    const { db, ws, id, token } = setup();
    P.newVersion(db, ws, id);
    const pub = P.openPublic(db, token, { countView: false });
    expect(pub.kind === "ok" && pub.superseded).toBe(true);
    expect(pub.kind === "ok" && pub.canRespond).toBe(false);
    expect(code(() => P.acceptPublic(db, token, { name: "Maria", ip: "1.1.1.1" }))).toBe("superseded");
  });

  it("link revogado deixa de abrir", () => {
    const { db, ws, id, token } = setup();
    P.revokeLink(db, ws, id);
    expect(P.openPublic(db, token, { countView: false }).kind).toBe("missing");
  });
});

describe("validade", () => {
  it("expira sozinha depois do prazo e bloqueia o aceite", () => {
    const db = mkDb(); const { ws } = mkAccount(db);
    let t = new Date("2026-12-01T12:00:00Z");
    setClock(() => t);
    const sent = P.sendVersion(db, ws, mkProposal(db, ws, { validityDays: 15 }).id);
    expect(sent.latest.expiresAt).toBe("2026-12-16T12:00:00.000Z");
    t = new Date("2026-12-16T11:59:00Z");
    expect(P.getProposal(db, ws, sent.id).latest.status).toBe("enviada");
    t = new Date("2026-12-16T12:00:01Z");
    expect(code(() => P.acceptPublic(db, sent.latest.token as string, { name: "Maria", ip: "1.1.1.1" }))).toBe("not_open");
    expect(P.getProposal(db, ws, sent.id).latest.status).toBe("expirada");
  });

  it("prorrogar cria nova versão enviada com nova validade", () => {
    const db = mkDb(); const { ws } = mkAccount(db);
    let t = new Date("2026-12-01T12:00:00Z");
    setClock(() => t);
    const sent = P.sendVersion(db, ws, mkProposal(db, ws, { validityDays: 5 }).id);
    t = new Date("2026-12-10T12:00:00Z");
    const ext = P.extendValidity(db, ws, sent.id, 10);
    expect(ext.latest.version).toBe(2);
    expect(ext.latest.status).toBe("enviada");
    expect(ext.latest.expiresAt).toBe("2026-12-20T12:00:00.000Z");
    expect(ext.latest.token).not.toBe(sent.latest.token);
  });

  it("expirada não pode ser reenviada sem prorrogar", () => {
    const db = mkDb(); const { ws } = mkAccount(db);
    let t = new Date("2026-12-01T12:00:00Z");
    setClock(() => t);
    const sent = P.sendVersion(db, ws, mkProposal(db, ws, { validityDays: 1 }).id);
    t = new Date("2026-12-05T00:00:00Z");
    P.getProposal(db, ws, sent.id);
    expect(code(() => P.sendVersion(db, ws, sent.id))).toBe("use_extend");
  });
});

describe("isolamento entre workspaces", () => {
  it("outro workspace recebe 404 em tudo", () => {
    const db = mkDb(); const a = mkAccount(db, "a@brio.test"); const b = mkAccount(db, "b@brio.test");
    const p = mkProposal(db, a.ws);
    for (const fn of [
      () => P.getProposal(db, b.ws, p.id), () => P.sendVersion(db, b.ws, p.id), () => P.listEvents(db, b.ws, p.id),
      () => P.updateDraft(db, b.ws, p.id, { data: sampleData() }), () => P.deleteDraft(db, b.ws, p.id),
    ]) expect(code(fn)).toBe("not_found");
    expect(P.listProposals(db, b.ws)).toHaveLength(0);
  });
  it("não usa cliente de outro workspace", () => {
    const db = mkDb(); const a = mkAccount(db, "a@brio.test"); const b = mkAccount(db, "b@brio.test");
    const p = mkProposal(db, a.ws);
    const clientId = p.client!.id;
    expect(code(() => P.createProposal(db, b.ws, { clientId, data: sampleData(), locale: "pt-BR" }))).toBe("client_invalid");
  });
});

describe("histórico", () => {
  it("registra criada, enviada, vista, comentada e aceita em ordem", () => {
    const db = mkDb(); const { ws } = mkAccount(db);
    const sent = P.sendVersion(db, ws, mkProposal(db, ws).id);
    const token = sent.latest.token as string;
    P.openPublic(db, token, { countView: true });
    P.commentPublic(db, token, { author: "Maria", body: "ok" });
    P.acceptPublic(db, token, { name: "Maria", ip: "1.1.1.1" });
    expect(P.listEvents(db, ws, sent.id).map((e) => e.type).reverse()).toEqual(["created", "sent", "viewed", "commented", "accepted"]);
  });
});

import { describe, expect, it } from "vitest";
import { createClient } from "@/lib/server/clients";
import { dueKinds, purgeOldViews, runFollowUps } from "@/lib/server/followups";
import { createProposal, getRow, loadVersion, saveProposal, sendProposal, setFollowUp } from "@/lib/server/proposals";
import { acceptProposal, trackOpen } from "@/lib/server/public";
import { tick } from "@/lib/server/scheduler";
import { freezeAt, makeUser, one, rows, useFreshDb } from "./db-helpers";

useFreshDb();

const base = { status: "enviada" as const, sent_at: "2026-12-01T10:00:00.000Z", first_viewed_at: null, valid_until: "2026-12-20" };

describe("regras (puras)", () => {
  it("não aberta: só depois de 3 dias", () => {
    expect(dueKinds(base, new Date("2026-12-03T10:00:00Z"))).toEqual([]);
    expect(dueKinds(base, new Date("2026-12-04T10:00:00Z"))).toEqual(["nao_aberta"]);
  });
  it("sem resposta: vista há 5 dias", () => {
    const p = { ...base, status: "vista" as const, first_viewed_at: "2026-12-02T10:00:00.000Z" };
    expect(dueKinds(p, new Date("2026-12-06T10:00:00Z"))).toEqual([]);
    expect(dueKinds(p, new Date("2026-12-07T10:00:00Z"))).toEqual(["sem_resposta"]);
  });
  it("vencendo: nos últimos 2 dias, nunca depois de vencida; encerradas não recebem", () => {
    expect(dueKinds(base, new Date("2026-12-19T00:00:00Z"))).toContain("vencendo");
    expect(dueKinds(base, new Date("2026-12-10T00:00:00Z"))).not.toContain("vencendo");
    expect(dueKinds(base, new Date("2026-12-21T12:00:00Z"))).not.toContain("vencendo");
    expect(dueKinds({ ...base, status: "aceita" }, new Date("2026-12-19T00:00:00Z"))).toEqual([]);
  });
});

async function sent(email = "marina@exemplo.com.br") {
  const seller = await makeUser("seller", "Rafael Teixeira");
  const client = createClient(seller, { name: "Ateliê Horizonte", email });
  freezeAt("2026-12-01T10:00:00Z");
  const p = createProposal(seller, { clientId: client.id });
  saveProposal(seller, p.id, { content: { ...loadVersion(p.id, 1), items: [{ ...loadVersion(p.id, 1).items[0]!, unitPrice: 100 }], validDays: 15 } });
  await sendProposal(seller, p.id, "http://app.test");
  return { seller, p: getRow(seller, p.id) };
}

describe("job de follow-up", () => {
  it("envia uma vez por (proposta, versão, tipo): rodar de novo não repete", async () => {
    const { p } = await sent();
    freezeAt("2026-12-05T10:00:00Z");
    expect(await runFollowUps("http://app.test", new Date("2026-12-05T10:00:00Z"))).toBe(1);
    expect(await runFollowUps("http://app.test", new Date("2026-12-05T10:05:00Z"))).toBe(0);
    const mails = rows<{ kind: string; to_addr: string }>("SELECT kind, to_addr FROM outbox WHERE kind LIKE 'followup%' ORDER BY id");
    expect(mails.map((m) => m.kind)).toEqual(["followup_nao_aberta", "followup_internal"]);
    expect(mails[0]!.to_addr).toBe("marina@exemplo.com.br");
    expect(rows("SELECT * FROM audit_log WHERE action = 'followup.sent'")).toHaveLength(1);
    expect(p.id).toBeGreaterThan(0);
  });

  it("nova versão enviada pode receber o lembrete de novo", async () => {
    const { seller, p } = await sent();
    await runFollowUps("http://app.test", new Date("2026-12-05T10:00:00Z"));
    freezeAt("2026-12-05T11:00:00Z");
    saveProposal(seller, p.id, { content: { ...loadVersion(p.id, 1), title: "Revisada" } });
    await sendProposal(seller, p.id, "http://app.test");
    expect(await runFollowUps("http://app.test", new Date("2026-12-09T12:00:00Z"))).toBe(1);
  });

  it("respeita o interruptor da proposta e não manda lembrete a quem já abriu pouco antes", async () => {
    const { seller, p } = await sent();
    setFollowUp(seller, p.id, false);
    expect(await runFollowUps("http://app.test", new Date("2026-12-09T10:00:00Z"))).toBe(0);
    setFollowUp(seller, p.id, true);
    freezeAt("2026-12-04T09:00:00Z");
    await trackOpen(p.public_token, { ip: "203.0.113.2", ua: "x", dnt: false });
    expect(await runFollowUps("http://app.test", new Date("2026-12-05T10:00:00Z"))).toBe(0);
  });

  it("não escreve para quem já respondeu", async () => {
    const { p } = await sent();
    await acceptProposal(p.public_token, { name: "Marina Duarte", selectedIds: [], confirm: true }, { ip: "203.0.113.3", ua: "x", dnt: false });
    expect(await runFollowUps("http://app.test", new Date("2026-12-19T10:00:00Z"))).toBe(0);
  });

  it("cliente sem e-mail: só o aviso interno, dizendo para copiar o link", async () => {
    await sent("");
    await runFollowUps("http://app.test", new Date("2026-12-05T10:00:00Z"));
    const m = rows<{ kind: string; body: string }>("SELECT kind, body FROM outbox WHERE kind LIKE 'followup%'");
    expect(m).toHaveLength(1);
    expect(m[0]!.body).toContain("copie o link");
  });

  it("tick expira vencidas e registra o estado do job", async () => {
    await sent();
    freezeAt("2026-12-30T10:00:00Z");
    await tick();
    expect(one<{ last_result: string }>("SELECT last_result FROM job_state WHERE name = 'tick'").last_result).toContain('"expired":1');
  });

  it("retenção apaga leituras antigas", async () => {
    const { p } = await sent();
    await trackOpen(p.public_token, { ip: "203.0.113.4", ua: "x", dnt: false });
    expect(purgeOldViews(365, new Date("2027-11-01T00:00:00Z"))).toBe(0);
    expect(purgeOldViews(365, new Date("2027-12-30T00:00:00Z"))).toBe(1);
  });
});

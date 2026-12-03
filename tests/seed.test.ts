import { describe, expect, it } from "vitest";
import { verifyAuditChain } from "@/lib/server/audit";
import { login, type User } from "@/lib/server/auth";
import { computeMetrics } from "@/lib/server/metrics";
import { listProposals, listVersions } from "@/lib/server/proposals";
import { DEMO_OWNER, DEMO_SELLER, ensureSeed, seedDemo } from "@/lib/server/seed";
import { verifyAcceptance } from "@/lib/server/public";
import { diffVersions } from "@/lib/server/proposals";
import { rows, freshDb } from "./db-helpers";

freshDb();

const asUser = (email: string) => rows<User>("SELECT id, email, name, role, active FROM users WHERE email = ?", email)[0]!;

describe("demo realista", () => {
  it("popula todos os estados do funil, versões com diff, aceite verificável e auditoria íntegra", async () => {
    await seedDemo();
    const owner = asUser(DEMO_OWNER);
    const all = listProposals(owner, { pageSize: 50 });
    expect(all.total).toBe(8);
    expect(all.counts).toMatchObject({ rascunho: 1, enviada: 2, vista: 1, aceita: 2, recusada: 1, expirada: 1 });
    expect(verifyAuditChain()).toMatchObject({ ok: true });
    for (const r of rows<{ proposal_id: number }>("SELECT proposal_id FROM acceptances WHERE decision = 'aceita'")) expect(verifyAcceptance(r.proposal_id)!.ok).toBe(true);
    const twoVersions = all.items.find((p) => p.title.startsWith("Site institucional da clínica"))!;
    expect(listVersions(twoVersions.id)).toHaveLength(2);
    const d = diffVersions(owner, twoVersions.id, 1, 2);
    expect(d.items.some((i) => i.kind === "removed" && i.name.startsWith("Identidade"))).toBe(true);
    expect(d.total.delta).toBeLessThan(0);
  });

  it("funil e conversão batem com os dados; vendedor só vê o seu", async () => {
    await seedDemo();
    const owner = asUser(DEMO_OWNER);
    const m = computeMetrics(owner);
    expect(m.funnel.map((f) => f.count)).toEqual([8, 7, 5, 3, 2]);
    expect(m.conversion).toBeCloseTo(2 / 7);
    expect(m.wonCents).toBeGreaterThan(0);
    expect(m.openCents).toBeGreaterThan(0);
    expect(m.bySeller.map((s) => s.seller).sort()).toEqual(["Marina Prado", "Rafael Teixeira"]);
    expect(m.sections.find((s) => s.section === "escopo")!.avgSeconds).toBeGreaterThan(10);
    expect(m.avgDaysToView).toBeGreaterThan(0);
    const rafael = computeMetrics(asUser(DEMO_SELLER));
    expect(rafael.funnel[0]!.count).toBe(4);
    expect(rafael.bySeller).toEqual([]);
    expect(computeMetrics(owner, { sellerId: asUser(DEMO_SELLER).id }).funnel[0]!.count).toBe(4);
    expect(computeMetrics(owner, { from: "2999-01-01" }).funnel[0]!.count).toBe(0);
    expect(computeMetrics(owner, { from: "2999-01-01" }).conversion).toBe(0);
  });

  it("login do demo funciona e reset zera e repopula sem duplicar", async () => {
    await seedDemo();
    expect((await login(DEMO_SELLER, process.env.DEMO_PASSWORD ?? "proposta-demo-2026", "10.0.0.1")).user.role).toBe("seller");
    await seedDemo({ reset: true });
    expect(rows("SELECT * FROM users")).toHaveLength(2);
    expect(rows("SELECT * FROM proposals")).toHaveLength(8);
    expect(verifyAuditChain().ok).toBe(true);
  });

  it("ensureSeed só popula banco vazio e respeita SEED_DEMO=0", async () => {
    process.env.SEED_DEMO = "0";
    await ensureSeed();
    expect(rows("SELECT * FROM users")).toHaveLength(0);
    delete process.env.SEED_DEMO;
    await ensureSeed();
    expect(rows("SELECT * FROM users")).toHaveLength(2);
    await ensureSeed();
    expect(rows("SELECT * FROM users")).toHaveLength(2);
  });
});

describe("o que pede ação hoje", () => {
  it("lista vencendo, vista sem resposta e sem abertura, e respeita o escopo", async () => {
    const { attentionList } = await import("@/lib/server/metrics");
    await seedDemo();
    const owner = asUser(DEMO_OWNER);
    const list = attentionList(owner);
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((a) => /Vence|Vista|Enviada/.test(a.reason))).toBe(true);
    expect(attentionList(asUser(DEMO_SELLER)).every((a) => list.some((x) => x.id === a.id))).toBe(true);
    expect(attentionList(owner, new Date("2030-01-01T00:00:00Z")).every((a) => a.reason.startsWith("Vence hoje"))).toBe(true);
  });
});

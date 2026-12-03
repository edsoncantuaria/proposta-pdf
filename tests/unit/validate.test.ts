import { describe, expect, it } from "vitest";
import { proposalProblems } from "@/lib/validate";
import { emptyData } from "@/lib/types";

const ok = { clientId: "c1", clientEmail: "c@x.test", profile: { legalName: "Estúdio Ltda", document: "529.982.247-25" }, locale: "pt-BR" as const };
const item = (over = {}) => ({ name: "Design", description: "", unit: "", group: "", optional: false, qtyH: 100, priceCents: 1000, ...over });

describe("pendências antes de enviar", () => {
  it("proposta completa não tem pendência", () => {
    expect(proposalProblems({ ...emptyData("pt-BR"), title: "Site", items: [item()] }, ok)).toEqual([]);
  });
  it("lista cada campo que falta, com o campo certo", () => {
    const p = proposalProblems({ ...emptyData("pt-BR"), title: " ", items: [item({ name: "" }), item({ qtyH: 0 })], phases: [{ name: "", duration: "", description: "" }], clauses: [{ title: "", body: "x" }] }, { ...ok, clientId: "", profile: { legalName: "", document: "123" } });
    const by = Object.fromEntries(p.map((x) => [x.field, x.text]));
    expect(by.client).toMatch(/cliente/i);
    expect(by.profile).toBeTruthy();
    expect(by.title).toMatch(/título/i);
    expect(by["items.0.name"]).toBe("Item 1: falta o nome");
    expect(by["items.1.qty"]).toBe("Item 2: a quantidade precisa ser maior que 0");
    expect(by["phases.0.name"]).toBe("Fase 1: falta o nome");
    expect(by["clauses.0.title"]).toBe("Cláusula 1: falta o título");
    expect(p.every((x) => x.level === "error")).toBe(true);
  });
  it("cliente sem e-mail bloqueia: o código de assinatura vai para ele", () => {
    const p = proposalProblems({ ...emptyData("pt-BR"), title: "S", items: [item()] }, { ...ok, clientEmail: " " });
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ field: "client", level: "error" });
  });
  it("item de valor zero só avisa (pode ser brinde), não bloqueia", () => {
    const p = proposalProblems({ ...emptyData("pt-BR"), title: "S", items: [item(), item({ name: "Bônus", priceCents: 0 })] }, ok);
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ field: "items.1.price", level: "warning" });
    expect(p[0].text).toContain("Bônus");
  });
  it("só itens opcionais não bastam", () => {
    const p = proposalProblems({ ...emptyData("pt-BR"), title: "S", items: [item({ optional: true })] }, ok);
    expect(p.map((x) => x.field)).toContain("items");
  });
  it("fala inglês quando a interface é inglês", () => {
    const p = proposalProblems({ ...emptyData("en"), title: "", items: [] }, { ...ok, locale: "en", clientId: "" });
    expect(p[0].text).toBe("Choose the client");
  });
});

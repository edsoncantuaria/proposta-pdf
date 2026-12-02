import { describe, expect, it } from "vitest";
import { exampleProposal } from "@/lib/example";
import { addDays, computeTotals, formatDate, formatMoney, toCents, validateProposal } from "@/lib/proposal";
import { buildView } from "@/lib/view";
import { isLocale } from "@/lib/i18n";
import { parseRecent } from "@/lib/store";
import { estimateLines } from "@/lib/pdf/text";
import { paginate } from "@/lib/pdf/paginate";

describe("valores", () => {
  it("converte para centavos sem erro de ponto flutuante", () => {
    expect(toCents(1.005)).toBe(101);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents(19.99)).toBe(1999);
  });
  it("calcula total, entrada e saldo", () => {
    const t = computeTotals(exampleProposal("pt").items, 40);
    expect(t.totalCents).toBe(1_740_000);
    expect(t.downPaymentCents).toBe(696_000);
    expect(t.balanceCents).toBe(1_044_000);
    expect(t.downPaymentCents + t.balanceCents).toBe(t.totalCents);
  });
  it("formata moeda e data por locale", () => {
    expect(formatMoney(1_740_000, "BRL", "pt")).toBe("R$ 17.400,00");
    expect(formatMoney(435_000, "USD", "en")).toBe("$4,350.00");
    expect(formatDate("2026-12-02", "pt")).toBe("2 de dez. de 2026");
    expect(formatDate("2026-12-02", "en")).toBe("Dec 2, 2026");
    expect(addDays("2026-12-20", 15)).toBe("2027-01-04");
  });
});

describe("validação", () => {
  it("aceita o exemplo nos dois idiomas", () => {
    expect(validateProposal(exampleProposal("pt")).ok).toBe(true);
    expect(validateProposal(exampleProposal("en")).ok).toBe(true);
  });
  it("reporta campos obrigatórios, e-mail, números e datas por caminho", () => {
    const bad = {
      ...exampleProposal("pt"),
      title: "  ",
      issuedOn: "2026-02-30",
      issuer: { ...exampleProposal("pt").issuer, email: "x" },
      items: [{ description: "a", details: "", quantity: 0, unitPrice: -1 }],
      downPaymentPercent: 120,
    };
    const r = validateProposal(bad);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors).toMatchObject({
        title: "required", issuedOn: "date", "issuer.email": "email",
        "items.0.quantity": "min", "items.0.unitPrice": "min", downPaymentPercent: "max",
      });
    }
  });
  it("rejeita lista vazia, itens demais e NaN", () => {
    const base = exampleProposal("pt");
    expect(validateProposal({ ...base, items: [] }).ok).toBe(false);
    expect(validateProposal({ ...base, items: Array(61).fill(base.items[0]) }).ok).toBe(false);
    const nan = validateProposal({ ...base, validDays: Number.NaN });
    expect(nan.ok).toBe(false);
  });
  it("faz trim dos textos", () => {
    const r = validateProposal({ ...exampleProposal("pt"), title: "  Olá  " });
    expect(r.ok && r.data.title).toBe("Olá");
  });
});

describe("view e utilitários", () => {
  it("omite entrada e saldo quando a entrada é 0%", () => {
    const v = buildView({ ...exampleProposal("pt"), downPaymentPercent: 0 }, "pt");
    expect(v.down).toBeNull();
    expect(v.balance).toBeNull();
  });
  it("isLocale", () => {
    expect(isLocale("pt") && isLocale("en") && !isLocale("es")).toBe(true);
  });
  it("estimateLines quebra por palavra e palavra longa", () => {
    expect(estimateLines("a b c", 100, 10)).toBe(1);
    expect(estimateLines("x".repeat(500), 50, 10)).toBeGreaterThan(5);
    expect(estimateLines("a\nb\nc", 100, 10)).toBe(3);
  });
  it("paginate repete cabeçalho, mantém ordem e respeita keepWithNext", () => {
    const head = { heightMm: 5, data: "H" };
    const rows = Array.from({ length: 10 }, (_, i) => ({ heightMm: 10, data: `r${i}`, repeatHeaderKey: "t" }));
    const pages = paginate([{ heightMm: 5, data: "T", keepWithNext: true }, ...rows], { pageHeightMm: 35, headers: { t: head } });
    expect(pages.flat().filter((b) => b.data.startsWith("r")).map((b) => b.data)).toEqual(rows.map((r) => r.data));
    for (const p of pages.slice(1)) expect(p[0]!.data).toBe("H");
    const keep = paginate([{ heightMm: 20, data: "a" }, { heightMm: 5, data: "T", keepWithNext: true }, { heightMm: 10, data: "b" }], { pageHeightMm: 30 });
    expect(keep.map((p) => p.map((b) => b.data))).toEqual([["a"], ["T", "b"]]);
  });
});

describe("parseRecent (localStorage)", () => {
  const ok = { id: "a1", savedAt: "2026-12-02T10:00:00.000Z", locale: "pt", proposal: exampleProposal("pt") };
  it("aceita entradas válidas e descarta lixo, JSON quebrado e propostas inválidas", () => {
    expect(parseRecent(null)).toEqual([]);
    expect(parseRecent("{nope")).toEqual([]);
    expect(parseRecent('{"a":1}')).toEqual([]);
    const raw = JSON.stringify([ok, null, { ...ok, id: 5 }, { ...ok, locale: "es" }, { ...ok, proposal: { title: "x" } }]);
    const list = parseRecent(raw);
    expect(list).toHaveLength(1);
    expect(list[0]!.id).toBe("a1");
  });
});

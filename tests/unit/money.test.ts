import { describe, expect, it } from "vitest";
import { calculate, formatQty, mulDiv, parseMoney, parseQty, type CalcInput } from "@/lib/money";

const base = (over: Partial<CalcInput> = {}): CalcInput => ({
  items: [{ name: "a", qtyH: 100, priceCents: 100000 }],
  discount: { type: "none" },
  tax: { bp: 0, mode: "added" },
  installments: 1,
  entry: { type: "none" },
  ...over,
});

describe("mulDiv", () => {
  it("arredonda half-up", () => {
    expect(mulDiv(1, 1, 2)).toBe(1); // 0,5 -> 1
    expect(mulDiv(1, 1, 3)).toBe(0);
    expect(mulDiv(5, 1, 10)).toBe(1);
    expect(mulDiv(4, 1, 10)).toBe(0);
  });
});

describe("calculate", () => {
  it("soma itens, desconto percentual e total", () => {
    const r = calculate(base({ items: [{ name: "a", qtyH: 100, priceCents: 240000 }, { name: "b", qtyH: 100, priceCents: 480000 }], discount: { type: "pct", bp: 500 } }));
    expect(r.subtotalCents).toBe(720000);
    expect(r.discountCents).toBe(36000);
    expect(r.totalCents).toBe(684000);
  });
  it("quantidade fracionária", () => {
    const r = calculate(base({ items: [{ name: "h", qtyH: 250, priceCents: 15000 }] }));
    expect(r.subtotalCents).toBe(37500);
  });
  it("desconto fixo nunca passa do subtotal", () => {
    expect(calculate(base({ discount: { type: "fixed", cents: 9999999 } })).totalCents).toBe(0);
  });
  it("imposto somado altera o total; incluso é informativo", () => {
    expect(calculate(base({ tax: { bp: 600, mode: "added" } })).totalCents).toBe(106000);
    const inc = calculate(base({ tax: { bp: 600, mode: "included" } }));
    expect(inc.totalCents).toBe(100000);
    expect(inc.taxCents).toBe(5660);
  });
  it("parcelas: soma sempre igual ao total, resto na última", () => {
    for (const total of [100000, 100001, 99999, 1, 2, 684000]) {
      for (const n of [1, 2, 3, 7, 12]) {
        const r = calculate(base({ items: [{ name: "x", qtyH: 100, priceCents: total }], installments: n }));
        expect(r.installments.reduce((s, v) => s + v, 0) + r.entryCents).toBe(r.totalCents);
        expect(r.installments).toHaveLength(n);
      }
    }
    const r = calculate(base({ items: [{ name: "x", qtyH: 100, priceCents: 100000 }], installments: 3 }));
    expect(r.installments).toEqual([33333, 33333, 33334]);
  });
  it("entrada em percentual e em valor", () => {
    const p = calculate(base({ entry: { type: "pct", bp: 3000 }, installments: 2 }));
    expect(p.entryCents).toBe(30000);
    expect(p.installments).toEqual([35000, 35000]);
    const f = calculate(base({ entry: { type: "fixed", cents: 999999999 } }));
    expect(f.entryCents).toBe(100000);
    expect(f.installments).toEqual([0]);
  });
  it("proposta sem itens vale zero", () => {
    expect(calculate(base({ items: [] })).totalCents).toBe(0);
  });
});

describe("parse", () => {
  it("parseMoney entende pt-BR e en", () => {
    expect(parseMoney("1.234,56")).toBe(123456);
    expect(parseMoney("1234.56")).toBe(123456);
    expect(parseMoney("R$ 2.400")).toBe(240000);
    expect(parseMoney("0,5")).toBe(50);
    expect(parseMoney("abc")).toBeNull();
  });
  it("parseQty e formatQty", () => {
    expect(parseQty("2,5")).toBe(250);
    expect(parseQty("0")).toBeNull();
    expect(formatQty(250)).toBe("2,5");
    expect(formatQty(300)).toBe("3");
  });
});

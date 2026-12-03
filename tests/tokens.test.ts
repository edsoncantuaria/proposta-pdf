import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../app/tokens.css", import.meta.url), "utf8");

function block(selector: RegExp): Record<string, string> {
  const m = selector.exec(css)!;
  const body = css.slice(m.index + m[0].length, css.indexOf("\n}", m.index));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((x) => [x[1]!, x[2]!.trim()]));
}
const light = block(/:root \{/);
const dark = { ...light, ...block(/:root\[data-theme="dark"\] \{/) };

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
};

const STATUS = ["rascunho", "enviada", "vista", "aceita", "recusada", "expirada"];

for (const [name, t] of [["claro", light], ["escuro", dark]] as const) {
  describe(`tokens de cor, tema ${name}`, () => {
    const text: [string, string, string][] = [
      ["--fg", "--bg", "texto"], ["--fg", "--surface", "texto em cartão"], ["--muted", "--bg", "texto secundário"], ["--muted", "--surface", "secundário em cartão"],
      ["--muted", "--sunken", "secundário rebaixado"], ["--accent", "--bg", "cobre de texto"], ["--accent", "--surface", "cobre em cartão"], ["--on-btn", "--btn", "botão primário"],
      ["--danger", "--bg", "erro"], ["--danger", "--surface", "erro em cartão"], ["--ok", "--bg", "sucesso"], ["--fg", "--field", "texto em campo"],
      ...STATUS.map((s) => [`--st-${s}-fg`, `--st-${s}-bg`, `chip ${s}`] as [string, string, string]),
    ];
    for (const [fg, bg, label] of text) it(`${label}: AA 4,5:1`, () => expect(ratio(t[fg]!, t[bg]!)).toBeGreaterThanOrEqual(4.5));
    it("borda de campo e foco: 3:1 (WCAG 1.4.11)", () => {
      expect(ratio(t["--field-border"]!, t["--bg"]!)).toBeGreaterThanOrEqual(3);
      expect(ratio(t["--field-border"]!, t["--field"]!)).toBeGreaterThanOrEqual(3);
      expect(ratio(t["--accent"]!, t["--bg"]!)).toBeGreaterThanOrEqual(3);
    });
  });
}

describe("movimento", () => {
  it("durações entre 120 e 240 ms e easing sem overshoot", () => {
    for (const k of ["--dur-fast", "--dur"]) {
      const ms = Number(/(\d+)ms/.exec(light[k]!)![1]);
      expect(ms).toBeGreaterThanOrEqual(120);
      expect(ms).toBeLessThanOrEqual(240);
    }
    const [, y1, , y2] = /cubic-bezier\(([^)]+)\)/.exec(light["--ease"]!)![1]!.split(",").map(Number);
    expect(y1).toBeLessThanOrEqual(1);
    expect(y2).toBeLessThanOrEqual(1);
  });
});

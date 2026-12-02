import { describe, expect, it } from "vitest";
import { COVER, PALETTES } from "@/lib/pdf/tokens";

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
};

describe("contraste WCAG AA (4,5:1) das duas paletas", () => {
  for (const [name, p] of Object.entries(PALETTES)) {
    it(`${name}: texto, secundário e cobre de texto sobre o fundo`, () => {
      expect(ratio(p.text, p.bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(p.muted, p.bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(p.accent, p.bg)).toBeGreaterThanOrEqual(4.5);
    });
  }
  it("capa: texto e cobre (texto grande, 3:1) sobre carvão", () => {
    expect(ratio(COVER.text, COVER.bg)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(COVER.muted, COVER.bg)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(COVER.copper, COVER.bg)).toBeGreaterThanOrEqual(3);
  });
});

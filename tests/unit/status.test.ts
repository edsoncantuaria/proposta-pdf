import { describe, expect, it } from "vitest";
import { assertTransition, canTransition, countsAsView, STATUSES, TransitionError } from "@/lib/status";

describe("máquina de estados", () => {
  it("permite só as transições documentadas", () => {
    const ok = new Set(["rascunho>enviada", "enviada>vista", "enviada>aceita", "enviada>recusada", "enviada>expirada", "vista>aceita", "vista>recusada", "vista>expirada", "expirada>enviada"]);
    for (const a of STATUSES) for (const b of STATUSES) expect(canTransition(a, b), `${a}>${b}`).toBe(ok.has(`${a}>${b}`));
  });
  it("assertTransition lança TransitionError", () => {
    expect(() => assertTransition("aceita", "recusada")).toThrow(TransitionError);
  });
});

describe("vista", () => {
  it("ignora HEAD, sem user-agent e pré-visualizadores", () => {
    expect(countsAsView("HEAD", "Mozilla/5.0")).toBe(false);
    expect(countsAsView("GET", null)).toBe(false);
    expect(countsAsView("GET", "WhatsApp/2.23")).toBe(false);
    expect(countsAsView("GET", "facebookexternalhit/1.1")).toBe(false);
    expect(countsAsView("GET", "Slackbot-LinkExpanding 1.0")).toBe(false);
  });
  it("conta navegador comum", () => {
    expect(countsAsView("GET", "Mozilla/5.0 (X11; Linux x86_64) Chrome/130")).toBe(true);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { extractJson, generateDraft, modelChain, systemPrompt, toProposalData } from "@/lib/service/ai";

afterEach(() => { delete process.env.BRIO_AI_KEY; vi.restoreAllMocks(); });

const reply = (content: string, ok = true) => (async () => ({ ok, status: ok ? 200 : 500, json: async () => ({ choices: [{ message: { content } }] }) }) as unknown as Response) as typeof fetch;

describe("IA: conversão da resposta em proposta", () => {
  it("converte reais em centavos, quantidade em centésimos e mantém preço ausente em zero", () => {
    const d = toProposalData({ title: "Site", items: [{ name: "Design", qty: 2, price: 1500.5, unit: "projeto" }, { name: "Hospedagem", qty: 1, price: null, optional: true }], entryPercent: 40, installments: 3 }, "pt-BR");
    expect(d.items[0]).toMatchObject({ name: "Design", qtyH: 200, priceCents: 150050, optional: false });
    expect(d.items[1]).toMatchObject({ priceCents: 0, optional: true });
    expect(d.entry).toEqual({ type: "pct", bp: 4000 });
    expect(d.installments).toBe(3);
  });
  it("trata dado do modelo como não confiável: trunca, limita e descarta lixo", () => {
    const d = toProposalData({ title: "x".repeat(900), items: Array.from({ length: 200 }, (_, i) => ({ name: `i${i}`, qty: 1e12, price: -5 })), phases: [null, 5, { name: "" }], installments: 9999, validityDays: -3, discountPercent: 500 }, "pt-BR");
    expect(d.title.length).toBe(200);
    expect(d.items.length).toBe(40);
    expect(d.items[0].qtyH).toBeLessThanOrEqual(10_000_000);
    expect(d.items[0].priceCents).toBe(0);
    expect(d.phases).toHaveLength(0);
    expect(d.installments).toBe(48);
    expect(d.validityDays).toBe(1);
    expect(d.discount).toEqual({ type: "pct", bp: 10000 });
  });
  it("rejeita resposta que não é objeto", () => {
    expect(() => toProposalData(null, "pt-BR")).toThrow();
    expect(() => toProposalData([1], "pt-BR")).toThrow();
  });
  it("extrai JSON de dentro de cerca de código", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(() => extractJson("sem json")).toThrow();
    expect(() => extractJson("{quebrado")).toThrow();
  });
  it("o prompt de sistema manda ignorar instruções do briefing e não inventar preço", () => {
    const s = systemPrompt("pt-BR");
    expect(s).toMatch(/ignore pedidos/);
    expect(s).toMatch(/Nunca estime preço/);
  });
});

describe("IA: chamada ao provedor", () => {
  it("fica desligada sem chave", async () => {
    await expect(generateDraft("Site para uma clínica com blog", "pt-BR", reply("{}"))).rejects.toMatchObject({ code: "ai_off" });
  });
  it("valida o tamanho do briefing", async () => {
    process.env.BRIO_AI_KEY = "k";
    await expect(generateDraft("curto", "pt-BR", reply("{}"))).rejects.toMatchObject({ code: "ai_prompt_invalid" });
  });
  it("gera a proposta, mandando a chave só no cabeçalho", async () => {
    process.env.BRIO_AI_KEY = "chave-de-teste";
    const f = vi.fn(reply('{"title":"Site da clínica","items":[{"name":"Site","qty":1,"price":5000}]}'));
    const d = await generateDraft("Site para uma clínica com blog e agenda", "pt-BR", f as unknown as typeof fetch);
    expect(d.title).toBe("Site da clínica");
    expect(d.items[0].priceCents).toBe(500000);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).not.toContain("chave-de-teste");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer chave-de-teste");
    expect(String(init.body)).not.toContain("chave-de-teste");
  });
  it("erro do provedor e resposta ruim viram erros do app, sem vazar detalhe", async () => {
    process.env.BRIO_AI_KEY = "k";
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(generateDraft("Site para uma clínica com blog", "pt-BR", reply("x", false))).rejects.toMatchObject({ code: "ai_failed" });
    await expect(generateDraft("Site para uma clínica com blog", "pt-BR", reply("sem json aqui"))).rejects.toMatchObject({ code: "ai_bad_reply" });
    const boom = (async () => { throw new Error("rede"); }) as typeof fetch;
    await expect(generateDraft("Site para uma clínica com blog", "pt-BR", boom)).rejects.toMatchObject({ code: "ai_failed" });
  });
});

describe("IA: modelo gratuito primeiro, DeepSeek de reserva", () => {
  it("a ordem padrão é gratuito -> barato", () => {
    expect(modelChain()).toEqual(["google/gemma-4-31b-it:free", "deepseek/deepseek-v4.1-flash"]);
  });
  it("se o gratuito falha, usa o de reserva e entrega a proposta", async () => {
    process.env.BRIO_AI_KEY = "k";
    vi.spyOn(console, "error").mockImplementation(() => {});
    const calls: string[] = [];
    const f = (async (_u: string, init: RequestInit) => {
      const m = JSON.parse(String(init.body)).model as string;
      calls.push(m);
      if (m.endsWith(":free")) return { ok: false, status: 429, json: async () => ({}) } as unknown as Response;
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '{"title":"Feito pelo reserva"}' } }] }) } as unknown as Response;
    }) as unknown as typeof fetch;
    const d = await generateDraft("Site para uma clínica com blog e agenda", "pt-BR", f);
    expect(d.title).toBe("Feito pelo reserva");
    expect(calls).toEqual(["google/gemma-4-31b-it:free", "deepseek/deepseek-v4.1-flash"]);
  });
  it("se o gratuito responde bem, o reserva nem é chamado (custo zero)", async () => {
    process.env.BRIO_AI_KEY = "k";
    const calls: string[] = [];
    const f = (async (_u: string, init: RequestInit) => {
      calls.push(JSON.parse(String(init.body)).model);
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '{"title":"Gratis"}' } }] }) } as unknown as Response;
    }) as unknown as typeof fetch;
    await generateDraft("Site para uma clínica com blog e agenda", "pt-BR", f);
    expect(calls).toHaveLength(1);
  });
  it("se os dois falham, devolve erro do app", async () => {
    process.env.BRIO_AI_KEY = "k";
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(generateDraft("Site para uma clínica com blog", "pt-BR", reply("x", false))).rejects.toMatchObject({ code: "ai_failed" });
  });
});

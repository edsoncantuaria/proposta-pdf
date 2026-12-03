import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { csvCell, reais, toCsv } from "@/lib/server/csv";
import { diffProposals, wordDiff } from "@/lib/diff";
import { exampleProposal } from "@/lib/example";
import { aiUsageToday, draftText, setAiProvider, openRouterProvider, DEFAULT_MODEL } from "@/lib/server/ai";
import { sendMail, setMailFetch, listOutbox } from "@/lib/server/mailer";
import { backupTo } from "@/lib/server/backup";
import { openDb, run, useDb } from "@/lib/server/db";
import { getCompany, saveCompany } from "@/lib/server/settings";
import { makeUser, rows, useFreshDb } from "./db-helpers";

useFreshDb();

describe("csv", () => {
  it("escapa aspas, separador e quebra de linha; neutraliza fórmulas", () => {
    expect(csvCell('a;b')).toBe('"a;b"');
    expect(csvCell('diz "oi"')).toBe('"diz ""oi"""');
    expect(csvCell("=1+1")).toBe("'=1+1");
    expect(csvCell("+55 11")).toBe("'+55 11");
    expect(csvCell("@x")).toBe("'@x");
    expect(csvCell(null)).toBe("");
    expect(csvCell(12)).toBe("12");
    expect(reais(123456)).toBe("1234,56");
    expect(toCsv(["a", "b"], [[1, "x;y"]])).toBe("﻿a;b\r\n1;\"x;y\"\r\n");
  });
});

describe("diff entre versões", () => {
  it("diff por palavras marca o que entrou e saiu", () => {
    const d = wordDiff("entrega em seis semanas", "entrega em quatro semanas");
    expect(d.filter((p) => p.type === "del").map((p) => p.text.trim())).toEqual(["seis"]);
    expect(d.filter((p) => p.type === "add").map((p) => p.text.trim())).toEqual(["quatro"]);
    expect(d.filter((p) => p.type === "same").map((p) => p.text).join("")).toBe("entrega em  semanas");
  });

  it("detecta campos, itens adicionados/removidos/alterados e condições", () => {
    const a = { ...exampleProposal("pt"), items: exampleProposal("pt").items.map((i, n) => ({ ...i, id: `i${n}` })) };
    const b = {
      ...a,
      title: "Site, cardápio e SEO",
      deadline: "Oito semanas",
      items: [{ ...a.items[0]!, unitPrice: 2000 }, ...a.items.slice(2), { id: "novo", description: "SEO local", details: "", quantity: 1, unitPrice: 1500, optional: true }],
      terms: [...a.terms.slice(1), "Nova condição"],
    };
    const d = diffProposals(a, b);
    expect(d.identical).toBe(false);
    expect(d.fields.map((f) => f.field)).toEqual(["title", "deadline"]);
    expect(d.items.map((i) => [i.kind, i.id])).toEqual([["changed", "i0"], ["added", "novo"], ["removed", "i1"]]);
    expect(d.items[0]!.changes[0]).toMatchObject({ field: "unitPrice", before: "2400.00", after: "2000.00" });
    expect(d.terms).toEqual({ added: ["Nova condição"], removed: [a.terms[0]] });
    // opcional novo não entra no total; o preço do item 0 caiu 400 e o item 1 (3600) saiu
    expect(d.total.delta).toBe(-(400 + 3600) * 100);
    expect(diffProposals(a, a).identical).toBe(true);
  });
});

describe("IA (fake, sem rede)", () => {
  it("gera rascunho, registra uso e respeita o teto diário", async () => {
    const u = await makeUser("seller", "Rafael Teixeira");
    process.env.AI_DAILY_CALLS = "2";
    let seen = "";
    setAiProvider({ complete: async (m, o) => ((seen = JSON.stringify([m, o])), { text: "Rascunho.", tokens: 100 }) });
    const r1 = await draftText(u, { kind: "intro", brief: "Site institucional para clínica", title: "Site", client: "Clínica" });
    expect(r1).toMatchObject({ text: "Rascunho.", remainingCalls: 1 });
    expect(seen).toContain('"maxTokens":350');
    await draftText(u, { kind: "terms", brief: "Site institucional para clínica" });
    expect(aiUsageToday()).toEqual({ calls: 2, tokens: 200 });
    await expect(draftText(u, { kind: "intro", brief: "Site institucional para clínica" })).rejects.toMatchObject({ code: "ai_cap" });
    delete process.env.AI_DAILY_CALLS;
  });

  it("brief curto, falha do provider e teto de tokens", async () => {
    const u = await makeUser("seller", "Rafael Teixeira");
    setAiProvider({ complete: async () => { throw new Error("boom"); } });
    await expect(draftText(u, { kind: "intro", brief: "curto" })).rejects.toMatchObject({ status: 400 });
    await expect(draftText(u, { kind: "intro", brief: "Descrição suficiente do serviço" })).rejects.toMatchObject({ code: "ai_failed" });
    expect(aiUsageToday().calls).toBe(0);
    process.env.AI_DAILY_TOKENS = "50";
    setAiProvider({ complete: async () => ({ text: "x", tokens: 60 }) });
    await draftText(u, { kind: "intro", brief: "Descrição suficiente do serviço" });
    await expect(draftText(u, { kind: "intro", brief: "Descrição suficiente do serviço" })).rejects.toMatchObject({ code: "ai_cap" });
    delete process.env.AI_DAILY_TOKENS;
  });

  it("provider OpenRouter monta a chamada certa (fetch simulado)", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const real = globalThis.fetch;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ choices: [{ message: { content: " Texto. " } }], usage: { total_tokens: 77 } }), { status: 200 });
    }) as typeof fetch;
    try {
      const out = await openRouterProvider("chave-de-teste").complete([{ role: "user", content: "oi" }], { maxTokens: 50 });
      expect(out).toEqual({ text: "Texto.", tokens: 77 });
      expect(calls[0]!.url).toBe("https://openrouter.ai/api/v1/chat/completions");
      const body = JSON.parse(String(calls[0]!.init.body));
      expect(body).toMatchObject({ model: DEFAULT_MODEL, max_tokens: 50 });
      expect((calls[0]!.init.headers as Record<string, string>).authorization).toBe("Bearer chave-de-teste");
    } finally {
      globalThis.fetch = real;
    }
  });
});

describe("e-mail", () => {
  it("driver log grava na caixa de saída", async () => {
    await sendMail({ kind: "x", to: "a@exemplo.com.br", subject: "Oi", body: "corpo" });
    expect(listOutbox({}).items[0]).toMatchObject({ driver: "log", status: "logged", to_addr: "a@exemplo.com.br" });
  });

  it("driver resend: sucesso e falha ficam registrados, sem derrubar o fluxo", async () => {
    process.env.MAIL_DRIVER = "resend";
    process.env.RESEND_API_KEY = "re_teste";
    let n = 0;
    setMailFetch((async (_u: unknown, init: RequestInit) => {
      n++;
      expect(JSON.parse(String(init.body)).to).toEqual(["a@exemplo.com.br"]);
      return new Response("{}", { status: n === 1 ? 200 : 500 });
    }) as typeof fetch);
    await sendMail({ kind: "x", to: "a@exemplo.com.br", subject: "1", body: "b" });
    await sendMail({ kind: "x", to: "a@exemplo.com.br", subject: "2", body: "b" });
    expect(rows<{ status: string }>("SELECT status FROM outbox ORDER BY id").map((r) => r.status)).toEqual(["sent", "failed"]);
    await sendMail({ kind: "x", to: "", subject: "3", body: "b" });
    expect(rows("SELECT * FROM outbox")).toHaveLength(2);
  });
});

describe("backup e restauração", () => {
  it("VACUUM INTO gera cópia íntegra que reabre com os mesmos dados; não sobrescreve", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "pp-bkp-"));
    try {
      saveCompany({ name: "Estúdio Prumo", email: "c@exemplo.com.br", phone: "", taxId: "", palette: "ink" });
      await makeUser("owner", "Marina Prado");
      const file = path.join(dir, "copia.db");
      backupTo(file);
      expect(() => backupTo(file)).toThrowError(/já existe/);
      const original = openDb(":memory:");
      useDb(openDb(file)); // restaurar = abrir a cópia
      expect(getCompany()).toMatchObject({ name: "Estúdio Prumo", palette: "ink" });
      expect(rows("SELECT email FROM users")).toHaveLength(1);
      expect((rows("PRAGMA integrity_check")[0] as { integrity_check: string }).integrity_check).toBe("ok");
      run("INSERT INTO settings (key, value) VALUES ('x','1')");
      useDb(original);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("migrações", () => {
  it("aplicam uma vez e ficam em user_version", () => {
    const d = openDb(":memory:");
    const v = (d.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
    expect(v).toBeGreaterThanOrEqual(1);
    expect(() => d.exec("INSERT INTO proposals (number, client_id, seller_id, title, public_token, created_at, updated_at, status) VALUES ('x',1,1,'t','tk','a','a','xxx')")).toThrow();
    expect(() => d.exec("INSERT INTO users (email,name,password_hash,role,created_at) VALUES ('a','b','c','admin','d')")).toThrow(); // CHECK de papel
  });
});

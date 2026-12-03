import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/pdf/route";
import { GET as health } from "@/app/health/route";
import { exampleProposal } from "@/lib/example";
import pkg from "../package.json";
import { pdfPages } from "./helpers";
import { useFreshDb } from "./db-helpers";

useFreshDb();

const call = (body: unknown, raw?: string) =>
  POST(new Request("http://x/api/pdf", { method: "POST", body: raw ?? JSON.stringify(body) }));

describe("POST /api/pdf", () => {
  it("devolve um PDF com os cabeçalhos certos", async () => {
    const res = await call({ locale: "pt", proposal: exampleProposal("pt") });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toContain('filename="proposta-2026-014.pdf"');
    const buf = Buffer.from(await res.arrayBuffer());
    expect((await pdfPages(buf)).join(" ")).toContain("Site e cardápio digital");
  });
  it("400 para JSON inválido, locale inválido e proposta inválida (com erros por campo)", async () => {
    expect((await call(null, "{nope")).status).toBe(400);
    expect((await call({ locale: "es", proposal: exampleProposal("pt") })).status).toBe(400);
    const res = await call({ locale: "pt", proposal: { ...exampleProposal("pt"), title: "" } });
    expect(res.status).toBe(400);
    expect((await res.json()).errors.title).toBe("required");
  });
  it("413 para corpo grande demais", async () => {
    expect((await call(null, "x".repeat(100_001))).status).toBe(413);
  });
});

describe("GET /health", () => {
  it("200 com nome e versão", async () => {
    const body = await health().json();
    expect(body).toMatchObject({ status: "ok", name: "proposta-pdf", version: pkg.version, db: true });
  });
  it("503 quando o banco não responde", async () => {
    const { useDb, openDb } = await import("@/lib/server/db");
    const broken = openDb(":memory:");
    broken.close();
    useDb(broken);
    const res = health();
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ status: "error", db: false });
  });
});

describe("limite de uso do gerador avulso", () => {
  it("responde 429 depois de 20 PDFs por minuto no mesmo IP", async () => {
    const mk = () => POST(new Request("http://x/api/pdf", { method: "POST", headers: { "x-forwarded-for": "198.51.100.200" }, body: "{" }));
    for (let i = 0; i < 20; i++) expect((await mk()).status).toBe(400);
    expect((await mk()).status).toBe(429);
  });
});

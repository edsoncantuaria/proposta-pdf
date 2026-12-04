import { describe, expect, it } from "vitest";
import { renderToBuffer } from "@react-pdf/renderer";
import { resolve } from "node:path";
import { buildContract } from "@/lib/contract";
import { ContractDocument } from "@/lib/pdf/ContractDocument";
import { registerFonts, type DocProps } from "@/lib/pdf/ProposalDocument";
import { emptyData, type StoredData } from "@/lib/types";
import type { SignatureView } from "@/lib/service/signatures";

registerFonts(resolve(process.cwd(), "public/fonts"));

const sig = (role: "issuer" | "client", name: string, document: string): SignatureView => ({
  role, code: role === "client" ? "ABC123" : "XYZ789", name, document, documentMasked: "", email: "x@y.test", method: "codigo_por_email", signedAt: "2026-12-04T15:30:00.000Z", ip: "127.0.0.1", docHash: "a".repeat(64),
});

const mk = (over: Partial<StoredData> = {}, lang: "pt-BR" | "en" = "pt-BR"): DocProps => ({
  data: {
    ...emptyData(lang),
    title: "Site institucional",
    scope: "Desenvolvimento do site.",
    deliverables: "Layout\nSite publicado",
    outOfScope: "Redação de textos",
    assumptions: "Conteúdo entregue até o dia 10",
    phases: [{ name: "Design", duration: "2 semanas", description: "Layout das telas" }],
    paymentNote: "Pix para a chave do CNPJ.",
    items: [{ name: "Site", description: "", unit: "un", group: "", optional: false, qtyH: 100, priceCents: 300000 }],
    entry: { type: "pct", bp: 3000 },
    installments: 3,
    clauses: [{ title: "Propriedade intelectual", body: "A cessão ocorre após o pagamento integral." }],
    snapshot: { client: { name: "Marina Silva", company: "Clínica Vida", email: "m@v.test", document: "52998224725" }, issuer: { name: "Estúdio", email: "e@e.test", legalName: "Estúdio Teste LTDA", document: "11222333000181", address: "Rua A, 10 - Niterói/RJ" } },
    ...over,
  },
  number: 7, version: 2, clientName: "Marina Silva", clientCompany: "Clínica Vida", issuerName: "Estúdio",
  signatures: [sig("issuer", "Estúdio Teste LTDA", "11222333000181"), sig("client", "Marina Silva", "52998224725")],
});

describe("contrato gerado da proposta aceita", () => {
  it("reorganiza o que foi aceito, em ordem e numerável", () => {
    const m = buildContract(mk());
    expect(m.title).toBe("Contrato de prestação de serviços");
    expect(m.intro).toContain("proposta nº 7 (versão 2)");
    expect(m.intro).toContain("04/12/2026");
    expect(m.parties[0]).toMatchObject({ role: "Contratada", name: "Estúdio Teste LTDA", document: "11.222.333/0001-81", address: "Rua A, 10 - Niterói/RJ" });
    expect(m.parties[1]).toMatchObject({ role: "Contratante", name: "Marina Silva · Clínica Vida", document: "529.982.247-25" });
    expect(m.clauses.map((c) => c.title)).toEqual(["Objeto", "Fora do escopo", "Responsabilidades do contratante", "Prazo e etapas", "Preço e forma de pagamento", "Propriedade intelectual", "Assinatura eletrônica"]);
    expect(m.clauses[0].bullets).toEqual(["Layout", "Site publicado"]);
    expect(m.clauses[3].bullets[0]).toBe("Design (2 semanas) — Layout das telas");
  });

  it("preço: total, entrada e parcelas batem com o cálculo da proposta", () => {
    const price = buildContract(mk()).clauses.find((c) => c.title === "Preço e forma de pagamento")!;
    expect(price.rows[0].value).toMatch(/3\.000,00/);
    expect(price.rows[1].label).toBe("Entrada");
    expect(price.rows[1].value).toMatch(/900,00/);
    expect(price.rows[2].label).toBe("3 parcelas");
    expect(price.paragraphs).toContain("Pix para a chave do CNPJ.");
  });

  it("cláusulas sem conteúdo não aparecem e a versão em inglês traduz títulos", () => {
    const m = buildContract(mk({ outOfScope: "", assumptions: "", phases: [], clauses: [], entry: { type: "none" }, installments: 1 }, "en"));
    expect(m.title).toBe("Services agreement");
    expect(m.clauses.map((c) => c.title)).toEqual(["Scope of services", "Price and payment", "Electronic signature"]);
    expect(m.parties[0].role).toBe("Contractor");
  });

  it("renderiza PDF com texto extraível, acentos e o registro de assinaturas", async () => {
    const buf = await renderToBuffer(<ContractDocument {...mk()} />);
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: false }).promise;
    let text = "";
    for (let i = 1; i <= doc.numPages; i++) text += (await (await doc.getPage(i)).getTextContent()).items.map((it) => ("str" in it ? it.str : "")).join(" ");
    expect(text).toContain("Contrato de prestação de serviços");
    expect(text).toContain("Responsabilidades do contratante");
    expect(text).toContain("ABC123");
    expect(text).toContain("a".repeat(64));
  });
});

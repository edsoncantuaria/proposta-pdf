import { describe, expect, it } from "vitest";
import { renderToBuffer } from "@react-pdf/renderer";
import { resolve } from "node:path";
import { ProposalDocument, registerFonts, type DocProps } from "@/lib/pdf/ProposalDocument";
import { emptyData, type StoredData } from "@/lib/types";

registerFonts(resolve(process.cwd(), "public/fonts"));

async function pages(buf: Buffer) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: false }).promise;
  const texts: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const c = await (await doc.getPage(i)).getTextContent();
    texts.push(c.items.map((it) => ("str" in it ? it.str : "")).join(" "));
  }
  return { n: doc.numPages, texts };
}

const mk = (n: number, over: Partial<StoredData> = {}, props: Partial<DocProps> = {}): DocProps => ({
  data: {
    ...emptyData("pt-BR"),
    title: "Site e cardápio digital",
    scope: "Design e desenvolvimento de um site.\n\nCom uma rodada de revisão.",
    items: Array.from({ length: n }, (_, i) => ({ name: `Entrega número ${i + 1} com ç ã é`, description: "descrição do item", unit: "un", qtyH: 100 * (i + 1), priceCents: 12345 + i })),
    discount: { type: "pct", bp: 500 },
    installments: 3,
    terms: "50% para começar.",
    ...over,
  },
  number: 7, version: 2, clientName: "Ateliê Horizonte", issuerName: "Estúdio Teste", expiresAt: "2026-12-18T12:00:00.000Z", ...props,
});

describe("PDF da proposta", () => {
  it("1 item: capa + 1 página, com texto extraível e acentos", async () => {
    const buf = await renderToBuffer(<ProposalDocument {...mk(1)} />);
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    const r = await pages(buf);
    expect(r.n).toBe(2);
    expect(r.texts[0]).toContain("Site e cardápio digital");
    expect(r.texts[0]).toContain("Ateliê Horizonte");
    expect(r.texts[1]).toContain("Entrega número 1 com ç ã é");
    expect(r.texts[1]).toContain("R$");
    expect(r.texts[1], "rodapé fixo").toContain("Estúdio Teste");
    expect(r.texts[1]).toMatch(/2 \/ 2/);
  });

  it("12 e 60 itens: nenhum item some e a tabela quebra em várias páginas", async () => {
    for (const n of [12, 60]) {
      const r = await pages(await renderToBuffer(<ProposalDocument {...mk(n)} />));
      const all = r.texts.join(" ");
      for (let i = 1; i <= n; i++) expect(all, `item ${i}/${n}`).toContain(`Entrega número ${i} com`);
      if (n === 60) expect(r.n).toBeGreaterThan(3);
    }
  });

  it("inglês, paleta tinta e aceite", async () => {
    const props = mk(2, { lang: "en", palette: "tinta" }, { acceptance: { name: "Maria Souza", at: "2026-12-05T15:00:00.000Z", hash: "a".repeat(64) } });
    const r = await pages(await renderToBuffer(<ProposalDocument {...props} />));
    const all = r.texts.join(" ");
    expect(all).toContain("Commercial proposal");
    expect(all).toContain("Accepted by Maria Souza");
    expect(all).toContain("$");
  });

  it("embute a fonte (não depende da fonte do leitor)", async () => {
    const buf = await renderToBuffer(<ProposalDocument {...mk(1)} />);
    expect(buf.toString("latin1")).toMatch(/\/FontFile\d?\b|\/FontFile2|\/FontFile3/);
  });
});

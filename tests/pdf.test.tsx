import { describe, expect, it } from "vitest";
import { exampleProposal } from "@/lib/example";
import { buildView } from "@/lib/view";
import { planProposal } from "@/lib/plan";
import { longProposal, norm, pdfPages, renderProposal } from "./helpers";

/** Rótulos com espaçamento entre letras saem do PDF como "P R O P O S TA": comparar sem espaços. */
const squash = (t: string) => t.replace(/\s+/g, "");

describe("PDF gerado", () => {
  it("proposta de exemplo em PT: capa + 1 folha, conteúdo e totais corretos", async () => {
    const proposal = exampleProposal("pt");
    const { pdf, pages, fileName } = await renderProposal(proposal, "pt");

    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(fileName).toBe("proposta-2026-014.pdf");
    const text = await pdfPages(pdf);
    expect(text).toHaveLength(pages);
    expect(pages).toBeLessThanOrEqual(2); // capa + 1 folha de conteúdo
    expect(text[0]).toContain("Site e cardápio digital"); // a capa traz o título e o cliente
    expect(text[0]).toContain("Ateliê Horizonte");

    const all = text.join(" ");
    for (const needle of [
      "Site e cardápio digital",
      "Ateliê Horizonte",
      "Estúdio Prumo",
      "PROPOSTA Nº 2026-014",
      "Descoberta e estrutura de conteúdo",
      "Cardápio digital editável",
      "Emitida 2 de dez. de 2026",
      "Válida até 17 de dez. de 2026",
      "R$ 17.400,00", // 2400 + 3600 + 4*1800 + 3000 + 1200
      "Entrada 40%",
      "R$ 6.960,00",
      "R$ 10.440,00",
      "Seis semanas a partir da entrada",
      "Página 2 de 2",
    ]) {
      expect(squash(all), needle).toContain(squash(needle));
    }
    expect(all).toContain("1 A entrada de 40% inicia o trabalho");
  });

  it("versão em inglês usa o idioma e a moeda do locale", async () => {
    const { pdf } = await renderProposal(exampleProposal("en"), "en");
    const all = (await pdfPages(pdf)).join(" ");
    expect(all).toContain("Website and digital menu");
    expect(all).toContain("Horizonte Atelier");
    expect(all).toContain("Issued Dec 2, 2026");
    expect(all).toContain("Down payment 40%");
    expect(all).toContain("Page 2 of 2");
    expect(all).toContain("$4,350.00"); // 600 + 900 + 4*450 + 750 + 300
  });

  it("fontes embutidas e paleta de tinta", async () => {
    const { pdf } = await renderProposal({ ...exampleProposal("pt"), palette: "ink" }, "pt");
    const raw = pdf.toString("latin1");
    expect(raw).toMatch(/Syne/);
    expect(raw).toMatch(/Manrope/);
    expect(raw).not.toMatch(/\/BaseFont\s*\/Helvetica/);
  });

  it("lista longa: quebra em várias páginas, nada se perde e a contagem bate com o plano", async () => {
    const proposal = longProposal("pt", 45);
    const view = buildView(proposal, "pt");
    const plan = planProposal(view);
    expect(plan.pages.length).toBeGreaterThan(2);

    const { pdf, pages } = await renderProposal(proposal, "pt");
    const text = await pdfPages(pdf);
    expect(pages).toBe(plan.pages.length + 1);
    expect(text).toHaveLength(plan.pages.length + 1);

    const all = text.join(" ");
    for (let i = 1; i <= 45; i++) expect(all).toContain(`Entrega ${String(i).padStart(2, "0")} com`);
    text.slice(1).forEach((t, i) => expect(t, `rodapé da página ${i + 2}`).toContain(`Página ${i + 2} de ${text.length}`));
    // cabeçalho da tabela repete nas páginas de continuação
    for (const t of text.slice(2)) {
      if (/Entrega \d\d com/.test(t)) expect(squash(t).toLowerCase()).toContain("descrição");
    }
    expect(norm(all)).toContain("Condições");
    expect(all).toContain("Seis semanas a partir da entrada");
  });

  it("cada folha do plano coincide com a folha real: primeiro e último item de cada página", async () => {
    const proposal = longProposal("pt", 30);
    const view = buildView(proposal, "pt");
    const plan = planProposal(view);
    const { pdf } = await renderProposal(proposal, "pt");
    const text = await pdfPages(pdf);
    plan.pages.forEach((blocks, i) => {
      const rows = blocks.flatMap((b) => (b.kind === "row" ? [b.index] : []));
      for (const index of rows) {
        expect(text[i + 1], `item ${index + 1} deveria estar na folha ${i + 2}`).toContain(
          `Entrega ${String(index + 1).padStart(2, "0")} com`,
        );
      }
    });
  });
});

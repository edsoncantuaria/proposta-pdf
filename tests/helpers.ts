import { extractText, getDocumentProxy } from "unpdf";
import type { Locale } from "@/lib/i18n";
import { exampleProposal } from "@/lib/example";
import type { Proposal } from "@/lib/proposal";
import { renderProposal } from "@/lib/render-proposal";

/** Normaliza espaços (NBSP e quebras) para comparar texto extraído do PDF. */
export const norm = (s: string) => s.replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

export function longProposal(locale: Locale, count: number): Proposal {
  const base = exampleProposal(locale);
  return {
    ...base,
    items: Array.from({ length: count }, (_, i) => ({
      description: `Entrega ${String(i + 1).padStart(2, "0")} com descrição um pouco mais longa para forçar quebra de linha na coluna`,
      details: i % 3 === 0 ? "Detalhe da entrega, também em mais de uma linha para variar a altura das linhas da tabela" : "",
      quantity: (i % 4) + 1,
      unitPrice: 100 + i * 7.5,
    })),
  };
}

export async function pdfPages(pdf: Buffer): Promise<string[]> {
  const doc = await getDocumentProxy(new Uint8Array(pdf));
  const { text } = await extractText(doc, { mergePages: false });
  return text.map(norm);
}

export { renderProposal };

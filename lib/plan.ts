import { paginate, type Block } from "./pdf/paginate";
import { estimateLines, textHeightMm } from "./pdf/text";
import { CONTENT_WIDTH_MM, GRID, span } from "./pdf/tokens";
import type { ProposalView } from "./view";

/**
 * Geometria do documento, em mm e pt. Usada pelo PDF e pelo preview: é o que os mantém iguais.
 * A capa não entra no plano (é sempre a folha 1); o plano cobre só as folhas de conteúdo.
 * Colunas: grelha de 12 (descrição 5, qtd 1, unitário 3, subtotal 3; metadados 4+4+4).
 */
export const L = {
  bodyPt: 9.5,
  bodyLh: 1.5,
  smallPt: 8.5,
  smallLh: 1.4,
  labelPt: 7.5,
  numPt: 9,
  sectionPt: 12,
  totalPt: 15,
  runningPt: 8,
  gapMm: 7,
  metaCols: 3,
  metaLabelMm: 4.5,
  headRuleMm: 3,
  tableHeadMm: 8,
  sectionTitleMm: 8,
  rowPadMm: 2.2,
  termNumMm: 8,
  termGapMm: 2.2,
  totalsRowMm: 6.4,
  closingGapMm: 5,
} as const;

export const META_COL_MM = span(4);
export const DESC_MM = span(5) + GRID.gutterMm;
export const QTY_MM = span(1) + GRID.gutterMm;
export const UNIT_MM = span(3) + GRID.gutterMm;
export const SUB_MM = span(3);
export const TOTALS_WIDTH_MM = span(6);
/** Folga horizontal interna da célula de descrição. */
const CELL_PAD_MM = GRID.gutterMm;

export type PlanBlock =
  | { kind: "head" }
  | { kind: "intro" }
  | { kind: "itemsHead"; withTitle: boolean }
  | { kind: "row"; index: number }
  | { kind: "totals" }
  | { kind: "deadline" }
  | { kind: "term"; index: number; withTitle: boolean }
  | { kind: "closing" };

const body = (text: string, widthMm: number) =>
  textHeightMm(estimateLines(text, widthMm, L.bodyPt), L.bodyPt, L.bodyLh);

function headHeight(v: ProposalView): number {
  const meta = Math.max(
    ...v.meta.map((c) => L.metaLabelMm + c.lines.reduce((a, line) => a + body(line, META_COL_MM), 0)),
  );
  return L.headRuleMm + meta + L.gapMm;
}

function rowHeight(v: ProposalView, i: number): number {
  const r = v.rows[i]!;
  const desc = body(r.description, DESC_MM - CELL_PAD_MM);
  const details = r.details
    ? textHeightMm(estimateLines(r.details, DESC_MM - CELL_PAD_MM, L.smallPt), L.smallPt, L.smallLh)
    : 0;
  const money = Math.max(...[r.unit, r.subtotal].map((m) => estimateLines(m, UNIT_MM - CELL_PAD_MM, L.numPt, 0.6)));
  const moneyH = textHeightMm(money, L.numPt, L.bodyLh);
  // +0,2 mm: a linha divisória inferior da linha
  return L.rowPadMm * 2 + Math.max(desc + details, moneyH) + 0.2;
}

export interface ProposalPlan {
  /** Folhas de conteúdo (a capa fica de fora). */
  pages: PlanBlock[][];
  /** Altura estimada ocupada em cada folha, em mm (para diagnóstico e testes). */
  usedMm: number[];
}

/** Decide, por estimativa de altura, o que cabe em cada folha A4 de conteúdo. */
export function planProposal(v: ProposalView): ProposalPlan {
  const blocks: Block<PlanBlock>[] = [{ heightMm: headHeight(v), data: { kind: "head" } }];
  if (v.intro) blocks.push({ heightMm: body(v.intro, CONTENT_WIDTH_MM) + L.gapMm, data: { kind: "intro" } });
  blocks.push({
    heightMm: L.sectionTitleMm + L.tableHeadMm,
    data: { kind: "itemsHead", withTitle: true },
    keepWithNext: true,
  });
  v.rows.forEach((_, index) =>
    blocks.push({ heightMm: rowHeight(v, index), data: { kind: "row", index }, repeatHeaderKey: "items" }),
  );
  const totalRows = 1 + (v.down ? 2 : 0);
  blocks.push({ heightMm: 4 + L.totalsRowMm * totalRows + L.gapMm, data: { kind: "totals" } });
  blocks.push({
    heightMm: L.sectionTitleMm + body(v.deadline, CONTENT_WIDTH_MM) + L.gapMm,
    data: { kind: "deadline" },
  });
  v.terms.forEach((term, index) =>
    blocks.push({
      heightMm: body(term, CONTENT_WIDTH_MM - L.termNumMm) + L.termGapMm + (index === 0 ? L.sectionTitleMm : 0),
      data: { kind: "term", index, withTitle: index === 0 },
    }),
  );
  blocks.push({
    heightMm:
      L.closingGapMm + textHeightMm(estimateLines(v.closing, CONTENT_WIDTH_MM, L.smallPt), L.smallPt, L.smallLh) + 2,
    data: { kind: "closing" },
  });

  const pages = paginate(blocks, {
    headers: { items: { heightMm: L.tableHeadMm, data: { kind: "itemsHead", withTitle: false } } },
  });
  return {
    pages: pages.map((page) => page.map((b) => b.data)),
    usedMm: pages.map((page) => page.reduce((sum, b) => sum + b.heightMm, 0)),
  };
}

/** Tamanho do título da capa (pt) conforme o comprimento, para nunca estourar a folha. */
export function coverTitlePt(title: string): number {
  if (title.length <= 24) return 46;
  if (title.length <= 48) return 36;
  if (title.length <= 80) return 28;
  return 22;
}

/** Medidas e cores compartilhadas entre o PDF e o preview em HTML. Unidades: mm e pt. */

export const PAGE = {
  widthMm: 210,
  heightMm: 297,
  marginXMm: 20,
  marginTopMm: 24,
  marginBottomMm: 22,
  /** Folga contra diferenças de quebra de linha entre navegador e PDF. */
  slackMm: 3,
} as const;

export const CONTENT_WIDTH_MM = PAGE.widthMm - PAGE.marginXMm * 2;
export const CONTENT_HEIGHT_MM = PAGE.heightMm - PAGE.marginTopMm - PAGE.marginBottomMm - PAGE.slackMm;

/** Grelha de 12 colunas. `span(n)` é a largura de n colunas incluindo as calhas entre elas. */
export const GRID = { columns: 12, gutterMm: 4 } as const;
export const COL_MM = (CONTENT_WIDTH_MM - GRID.gutterMm * (GRID.columns - 1)) / GRID.columns;
export const span = (n: number): number => COL_MM * n + GRID.gutterMm * (n - 1);

export const FONT = {
  /** Capa e títulos. */
  display: "Syne",
  /** Corpo e números. */
  body: "Manrope",
} as const;

export const PT_TO_MM = 25.4 / 72;

export type PaletteName = "paper" | "ink";

export interface Palette {
  /** Fundo das páginas de conteúdo. */
  bg: string;
  text: string;
  muted: string;
  rule: string;
  /** Cobre para texto pequeno (contraste AA sobre `bg`). */
  accent: string;
  /** Cobre de filetes e de texto grande. */
  copper: string;
}

/** Carvão #242220, cobre #b87333, papel #f4efe6, tinta #1b1916. */
export const CHARCOAL = "#242220";
export const COPPER = "#b87333";
export const PAPER = "#f4efe6";
export const INK = "#1b1916";

export const PALETTES: Record<PaletteName, Palette> = {
  paper: { bg: PAPER, text: INK, muted: "#5c564e", rule: "#d6cfc2", accent: "#8f5524", copper: COPPER },
  ink: { bg: CHARCOAL, text: PAPER, muted: "#a8a196", rule: "#3d3a36", accent: "#d39a62", copper: COPPER },
};

/** A capa é sempre carvão com texto de papel, nas duas paletas. */
export const COVER = { bg: CHARCOAL, text: PAPER, muted: "#a8a196", copper: COPPER } as const;

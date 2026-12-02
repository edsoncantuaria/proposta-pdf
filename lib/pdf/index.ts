/**
 * Base de PDF reaproveitável (A4, fontes embutidas, paginação por blocos).
 * Não importa nada do app de propostas: copie a pasta `lib/pdf/` ou importe `@/lib/pdf`.
 */
export * from "./tokens";
export { registerFonts } from "./fonts";
export { estimateLines, textHeightMm } from "./text";
export { paginate, type Block, type PaginateOptions } from "./paginate";
export { renderPdfBuffer } from "./render";

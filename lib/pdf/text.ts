import { PT_TO_MM } from "./tokens";

/** Largura média de um caractere em Manrope, em em (calibrada contra o PDF renderizado; PAGE.slackMm cobre o resto). */
const AVG_CHAR_EM = 0.47;

/** Estima quantas linhas `text` ocupa numa coluna de `widthMm`, quebrando por palavra. */
export function estimateLines(text: string, widthMm: number, fontPt: number, charEm = AVG_CHAR_EM): number {
  const perLine = Math.max(1, Math.floor(widthMm / (fontPt * PT_TO_MM * charEm)));
  let lines = 0;
  for (const paragraph of text.split("\n")) {
    let used = 0;
    let n = 1;
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      let len = word.length;
      while (len > perLine) {
        // palavra maior que a linha é quebrada à força (como o PDF e o navegador fazem)
        if (used > 0) n++;
        n += Math.floor((len - 1) / perLine);
        len = len % perLine || perLine;
        used = 0;
      }
      if (used === 0) used = len;
      else if (used + 1 + len <= perLine) used += 1 + len;
      else {
        n++;
        used = len;
      }
    }
    lines += n;
  }
  return lines;
}

/** Altura em mm de `lines` linhas com `fontPt` e `lineHeight` (múltiplo do corpo). */
export function textHeightMm(lines: number, fontPt: number, lineHeight: number): number {
  return lines * fontPt * lineHeight * PT_TO_MM;
}

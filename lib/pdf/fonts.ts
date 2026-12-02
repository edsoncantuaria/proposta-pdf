import path from "node:path";
import { Font } from "@react-pdf/renderer";
import { FONT } from "./tokens";

let done = false;

/**
 * Registra Syne (títulos) e Manrope (corpo) (OFL, WOFF estático, subconjunto latin).
 * O react-pdf só aceita TTF/WOFF e não renderiza fontes variáveis, por isso um arquivo por peso.
 * Idempotente. `dir` aponta para a pasta com os .woff (padrão: public/fonts).
 */
// O trace dos .woff vem de outputFileTracingIncludes (next.config.ts); o ignore evita incluir o projeto inteiro.
export function registerFonts(dir = path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "fonts")): void {
  if (done) return;
  const f = (name: string) => path.join(dir, name);
  Font.register({
    family: FONT.display,
    fonts: [
      { src: f("syne-latin-600-normal.woff"), fontWeight: 600 },
      { src: f("syne-latin-700-normal.woff"), fontWeight: 700 },
      { src: f("syne-latin-800-normal.woff"), fontWeight: 800 },
    ],
  });
  Font.register({
    family: FONT.body,
    fonts: [
      { src: f("manrope-latin-400-normal.woff"), fontWeight: 400 },
      { src: f("manrope-latin-500-normal.woff"), fontWeight: 500 },
      { src: f("manrope-latin-600-normal.woff"), fontWeight: 600 },
      { src: f("manrope-latin-700-normal.woff"), fontWeight: 700 },
    ],
  });
  // Sem hifenização automática: o preview HTML não hifeniza, e as duas saídas precisam quebrar igual.
  Font.registerHyphenationCallback((word) => [word]);
  done = true;
}

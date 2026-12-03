// Glossário do produto (docs/produto.md, seção 9): termos que não podem aparecer no texto em português.
// Confere o dicionário pt-BR da interface e a copy PT da landing. Rode: npm run check:copy
import { readFileSync } from "node:fs";

const forbidden = [
  [/\bdashboard\b/i, "Hoje"],
  [/\btemplates?\b/i, "Modelo"],
  [/\b(lead|deal|pipeline)s?\b/i, "Cliente, proposta"],
  [/\b(webhook|slug)s?\b/i, "(não aparece)"],
  [/\bAPI\b/, "(não aparece)"],
  [/\be-?signature\b|\bsignature\b/i, "Aceite"],
  [/\b(draft|viewed)\b/i, "Rascunho, vista"],
  [/\bfollow-?up\b/i, "Lembrar o cliente"],
  [/\bsubmit\b/i, "Enviar"],
  [/\bexpire[sd]?\b/i, "Vencer, vence em"],
];

function section(src, start, end) {
  const a = src.indexOf(start);
  const b = end ? src.indexOf(end, a) : src.length;
  if (a < 0 || b < 0) throw new Error(`trecho não encontrado: ${start}`);
  return src.slice(a, b);
}

const i18n = readFileSync("src/lib/i18n.ts", "utf8");
const land = readFileSync("src/lib/landing.ts", "utf8");
const extra = readFileSync("src/lib/i18n-extra.ts", "utf8");
const targets = [
  ["i18n pt-BR", section(i18n, "const pt = {", "const en: Messages")],
  ["i18n-extra pt-BR", section(extra, "const pt = {", "const en: Extra")],
  ["i18n-ui pt-BR", section(readFileSync("src/lib/i18n-ui.ts", "utf8"), "const pt = {", "const en: Ui")],
  ["landing pt-BR", section(land, '"pt-BR": {', "  en: {")],
];

let bad = 0;
for (const [name, text] of targets) {
  // só o conteúdo de strings; ignora chaves de objeto e nomes de código
  const strings = [...text.matchAll(/"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1] ?? m[2]);
  for (const s of strings) {
    for (const [re, use] of forbidden) {
      if (re.test(s)) { console.error(`FAIL ${name}: "${s.slice(0, 80)}" contém termo fora do glossário (use: ${use})`); bad++; }
    }
  }
}
if (bad) process.exit(1);
console.log("OK: texto em português segue o glossário");

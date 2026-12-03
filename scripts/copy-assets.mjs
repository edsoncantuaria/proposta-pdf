// Copia o worker do pdf.js para public/ (usado na prévia do PDF). Roda em postinstall, predev e prebuild.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = resolve(root, "node_modules/pdfjs-dist/build/pdf.worker.min.mjs");
if (existsSync(src)) {
  mkdirSync(resolve(root, "public"), { recursive: true });
  copyFileSync(src, resolve(root, "public/pdf.worker.min.mjs"));
}

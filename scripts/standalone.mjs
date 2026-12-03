// O build "standalone" não leva .next/static nem public/. Copia os dois para o servidor poder rodar sozinho.
import { cpSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, ".next/standalone");
if (!existsSync(out)) { console.error("Rode `npm run build` antes."); process.exit(1); }
cpSync(resolve(root, ".next/static"), resolve(out, ".next/static"), { recursive: true });
cpSync(resolve(root, "public"), resolve(out, "public"), { recursive: true });

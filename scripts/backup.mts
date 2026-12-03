/** Cópia consistente do banco (VACUUM INTO). Uso: npm run backup -- caminho/copia.db  (usa DATA_DIR como o app). */
import path from "node:path";
import { backupTo } from "../lib/server/backup";
import { dataDir } from "../lib/server/db";

const target = process.argv[2];
if (!target) {
  console.error("Uso: npm run backup -- caminho/copia.db");
  process.exit(1);
}
backupTo(path.resolve(target));
console.log(`Backup gravado em ${path.resolve(target)} (origem: ${path.join(dataDir(), "proposta.db")})`);

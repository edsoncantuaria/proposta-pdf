import { existsSync } from "node:fs";
import { db } from "./db";

/** Cópia consistente do banco em uso (VACUUM INTO), segura com o app rodando. Recusa sobrescrever. */
export function backupTo(file: string) {
  if (existsSync(file)) throw new Error(`O arquivo ${file} já existe; escolha outro nome.`);
  db().prepare("VACUUM INTO ?").run(file);
}

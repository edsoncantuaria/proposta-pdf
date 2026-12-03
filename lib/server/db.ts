import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { MIGRATIONS } from "./migrations";

export type Db = DatabaseSync;

export function migrate(db: Db) {
  const current = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
  MIGRATIONS.forEach((sql, i) => {
    const version = i + 1;
    if (version <= current) return;
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(sql);
      db.exec(`PRAGMA user_version = ${version}`);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  });
}

export function openDb(file: string): Db {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;");
  migrate(db);
  return db;
}

const g = globalThis as unknown as { __db?: Db };

export const dataDir = () => process.env.DATA_DIR ?? path.join(process.cwd(), "data");

/** Conexão única do processo (o driver é síncrono; WAL permite leitores durante a escrita). */
export function db(): Db {
  return (g.__db ??= openDb(path.join(dataDir(), "proposta.db")));
}

/** Para testes: troca a conexão global por uma em memória. */
export function swapDb(next: Db) {
  g.__db = next;
}

export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    d.exec("COMMIT");
    return out;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

export const all = <T = Record<string, unknown>>(sql: string, ...p: (string | number | null)[]) => db().prepare(sql).all(...p) as T[];
export const get = <T = Record<string, unknown>>(sql: string, ...p: (string | number | null)[]) => db().prepare(sql).get(...p) as T | undefined;
export const run = (sql: string, ...p: (string | number | null)[]) => db().prepare(sql).run(...p);

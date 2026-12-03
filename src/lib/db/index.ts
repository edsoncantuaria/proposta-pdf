import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { migrations } from "./migrations";

export type Db = DatabaseSync;

let instance: Db | null = null;

export function dbPath(): string {
  return process.env.BRIO_DB ?? resolve(process.cwd(), "data/brio.db");
}

/** Abre (ou cria) um banco e aplica as migrações pendentes. */
export function openDb(file: string): Db {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;");
  migrate(db);
  return db;
}

export function migrate(db: Db): number {
  db.exec("CREATE TABLE IF NOT EXISTS schema_migrations (id INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)");
  const done = new Set((db.prepare("SELECT id FROM schema_migrations").all() as { id: number }[]).map((r) => r.id));
  let applied = 0;
  for (const m of migrations) {
    if (done.has(m.id)) continue;
    db.exec("BEGIN");
    try {
      db.exec(m.sql);
      db.prepare("INSERT INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)").run(m.id, m.name, new Date().toISOString());
      db.exec("COMMIT");
      applied++;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  return applied;
}

export function getDb(): Db {
  if (!instance) instance = openDb(dbPath());
  return instance;
}

/** Só para testes: troca o banco global. */
export function setDb(db: Db | null): void {
  instance = db;
}

let spSeq = 0;

/** Transação com reentrada: dentro de outra, vira SAVEPOINT. */
export function tx<T>(db: Db, fn: () => T): T {
  const nested = db.isTransaction;
  const sp = `sp_${++spSeq}`;
  db.exec(nested ? `SAVEPOINT ${sp}` : "BEGIN IMMEDIATE");
  try {
    const out = fn();
    db.exec(nested ? `RELEASE ${sp}` : "COMMIT");
    return out;
  } catch (e) {
    db.exec(nested ? `ROLLBACK TO ${sp}; RELEASE ${sp}` : "ROLLBACK");
    throw e;
  }
}

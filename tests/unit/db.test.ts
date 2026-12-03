import { describe, expect, it } from "vitest";
import { migrate, openDb } from "@/lib/db";
import { migrations } from "@/lib/db/migrations";

describe("migrações", () => {
  it("aplicam em banco vazio e são idempotentes", () => {
    const db = openDb(":memory:");
    expect(migrate(db)).toBe(0);
    const ids = (db.prepare("SELECT id FROM schema_migrations ORDER BY id").all() as { id: number }[]).map((r) => r.id);
    expect(ids).toEqual(migrations.map((m) => m.id));
  });
  it("ligam chaves estrangeiras e removem em cascata", () => {
    const db = openDb(":memory:");
    expect((db.prepare("PRAGMA foreign_keys").get() as { foreign_keys: number }).foreign_keys).toBe(1);
    db.prepare("INSERT INTO workspaces (id,name,created_at) VALUES ('w','x','t')").run();
    db.prepare("INSERT INTO clients (id,workspace_id,name,created_at) VALUES ('c','w','n','t')").run();
    db.prepare("DELETE FROM workspaces WHERE id='w'").run();
    expect(db.prepare("SELECT count(*) n FROM clients").get()).toEqual({ n: 0 });
  });
});

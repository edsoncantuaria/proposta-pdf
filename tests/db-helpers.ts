import { afterEach, beforeEach } from "vitest";
import { clock, hashPassword, resetRateLimits } from "@/lib/server/core";
import { openDb, run, useDb } from "@/lib/server/db";
import type { User } from "@/lib/server/auth";
import { setAiProvider } from "@/lib/server/ai";
import { setMailFetch } from "@/lib/server/mailer";
import { db } from "@/lib/server/db";

const realNow = clock.now;
const realFetch = (...a: Parameters<typeof fetch>) => fetch(...a);

export const PASSWORD = "senha-de-teste-123";

/** Banco em memória novo e relógio real a cada teste. */
export function useFreshDb() {
  beforeEach(() => {
    useDb(openDb(":memory:"));
    resetRateLimits();
  });
  afterEach(() => {
    clock.now = realNow;
    setAiProvider(null);
    setMailFetch(realFetch as typeof fetch);
    delete process.env.MAIL_DRIVER;
    delete process.env.RESEND_API_KEY;
  });
}

export const freezeAt = (iso: string) => {
  clock.now = () => new Date(iso);
};

let hash: string | null = null;
export async function makeUser(role: "owner" | "seller", name: string, email = `${name.toLowerCase().replace(/\s+/g, ".")}@exemplo.com.br`): Promise<User> {
  hash ??= await hashPassword(PASSWORD);
  const id = Number(run("INSERT INTO users (email, name, password_hash, role, created_at) VALUES (?,?,?,?,?)", email, name, hash, role, new Date().toISOString()).lastInsertRowid);
  return { id, email, name, role, active: 1 };
}

export const rows = <T = Record<string, unknown>>(sql: string, ...p: (string | number | null)[]) => db().prepare(sql).all(...p) as T[];
export const one = <T = Record<string, unknown>>(sql: string, ...p: (string | number | null)[]) => db().prepare(sql).get(...p) as T;

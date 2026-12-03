import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { Db } from "@/lib/db";
import { tx } from "@/lib/db";
import { addDays, nowIso } from "@/lib/clock";
import { newId, newToken, sha256 } from "@/lib/crypto";
import { localeSchema, type Locale } from "@/lib/types";
import { AppError, badRequest } from "./errors";
import { sendMail } from "@/lib/mail";
import { seedStarter } from "./starter";

const N = 16384;
export function hashPassword(pw: string): string {
  const salt = randomBytes(16);
  const dk = scryptSync(pw, salt, 64, { N });
  return `scrypt$${N}$${salt.toString("base64")}$${dk.toString("base64")}`;
}
export function verifyPassword(pw: string, stored: string): boolean {
  const [alg, n, salt, hash] = stored.split("$");
  if (alg !== "scrypt") return false;
  const expected = Buffer.from(hash, "base64");
  const dk = scryptSync(pw, Buffer.from(salt, "base64"), expected.length, { N: Number(n) });
  return timingSafeEqual(dk, expected);
}
// Hash de uma senha qualquer, para gastar o mesmo tempo quando o e-mail não existe.
const DUMMY = hashPassword("dummy-password-for-timing");

export const signupSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(8).max(200),
  locale: localeSchema.default("pt-BR"),
});

export function signup(db: Db, input: unknown): { userId: string; workspaceId: string } {
  const p = signupSchema.safeParse(input);
  if (!p.success) throw badRequest("signup_invalid");
  const { name, email, password, locale } = p.data;
  return tx(db, () => {
    if (db.prepare("SELECT 1 FROM users WHERE email=?").get(email)) throw new AppError(409, "email_taken");
    const wid = newId();
    const uid = newId();
    const at = nowIso();
    db.prepare("INSERT INTO workspaces (id, name, locale, issuer_email, created_at) VALUES (?,?,?,?,?)").run(wid, name, locale, email, at);
    db.prepare("INSERT INTO users (id, workspace_id, email, password_hash, created_at) VALUES (?,?,?,?,?)").run(uid, wid, email, hashPassword(password), at);
    seedStarter(db, wid, locale);
    return { userId: uid, workspaceId: wid };
  });
}

export function login(db: Db, emailRaw: string, password: string): { userId: string } {
  const email = emailRaw.trim().toLowerCase();
  const u = db.prepare("SELECT id, password_hash FROM users WHERE email=?").get(email) as { id: string; password_hash: string } | undefined;
  const ok = verifyPassword(password, u?.password_hash ?? DUMMY);
  if (!u || !ok) throw new AppError(401, "invalid_credentials");
  return { userId: u.id };
}

export const SESSION_DAYS = 30;

export function createSession(db: Db, userId: string): string {
  const token = newToken() + newToken();
  const at = nowIso();
  db.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?,?,?,?)").run(sha256(token), userId, at, addDays(at, SESSION_DAYS));
  return token;
}

export type SessionUser = { userId: string; email: string; workspaceId: string; workspaceName: string; locale: Locale; issuerEmail: string };

export function resolveSession(db: Db, token: string | undefined): SessionUser | null {
  if (!token) return null;
  const r = db
    .prepare(
      `SELECT u.id AS userId, u.email, w.id AS workspaceId, w.name AS workspaceName, w.locale, w.issuer_email AS issuerEmail, s.expires_at
       FROM sessions s JOIN users u ON u.id=s.user_id JOIN workspaces w ON w.id=u.workspace_id WHERE s.token_hash=?`,
    )
    .get(sha256(token)) as (SessionUser & { expires_at: string }) | undefined;
  if (!r) return null;
  if (r.expires_at < nowIso()) {
    destroySession(db, token);
    return null;
  }
  const { expires_at: _e, ...user } = r; // eslint-disable-line @typescript-eslint/no-unused-vars
  return user;
}

export function destroySession(db: Db, token: string | undefined): void {
  if (token) db.prepare("DELETE FROM sessions WHERE token_hash=?").run(sha256(token));
}

/** Resposta idêntica para e-mail existente e inexistente. */
export async function requestReset(db: Db, emailRaw: string, baseUrl: string): Promise<void> {
  const email = emailRaw.trim().toLowerCase();
  const u = db.prepare("SELECT id FROM users WHERE email=?").get(email) as { id: string } | undefined;
  if (!u) return;
  const token = newToken();
  const at = nowIso();
  db.prepare("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?,?,?)").run(sha256(token), u.id, addDays(at, 1 / 24));
  await sendMail({ to: email, subject: "Redefinir senha / Reset password", text: `${baseUrl}/redefinir/${token}\n\nO link vale por 1 hora. / This link is valid for 1 hour.` });
}

export function resetPassword(db: Db, token: string, password: string): void {
  if (password.length < 8 || password.length > 200) throw badRequest("password_invalid");
  tx(db, () => {
    const r = db.prepare("SELECT user_id, expires_at, used_at FROM password_resets WHERE token_hash=?").get(sha256(token)) as { user_id: string; expires_at: string; used_at: string | null } | undefined;
    if (!r || r.used_at || r.expires_at < nowIso()) throw badRequest("reset_invalid");
    db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(hashPassword(password), r.user_id);
    db.prepare("UPDATE password_resets SET used_at=? WHERE token_hash=?").run(nowIso(), sha256(token));
    db.prepare("DELETE FROM sessions WHERE user_id=?").run(r.user_id);
  });
}

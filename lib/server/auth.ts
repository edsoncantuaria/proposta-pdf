import { z } from "zod";
import { AppError, clock, dummyHash, forbidden, hashPassword, isRateLimited, notFound, nowIso, randomToken, rateClear, rateHit, rateLimit, sha256, verifyPassword } from "./core";
import { audit, userActor } from "./audit";
import { all, get, run, tx } from "./db";
import { sendMail } from "./mailer";

export type Role = "owner" | "seller";
export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
  active: number;
}

export const SESSION_COOKIE = "pp_session";
export const SESSION_DAYS = 7;
const MIN_PASSWORD = 10;

export function parseCookie(header: string | null | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

export function sessionCookie(token: string, maxAgeSeconds: number): string {
  const secure = process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "0" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

const addMs = (ms: number) => new Date(clock.now().getTime() + ms).toISOString();

export const passwordRule = z.string().min(MIN_PASSWORD, `A senha precisa de pelo menos ${MIN_PASSWORD} caracteres.`).max(200);
const emailRule = z.string().trim().toLowerCase().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "E-mail inválido.").max(120);

export async function login(emailRaw: unknown, password: unknown, ip: string): Promise<{ token: string; user: User }> {
  const email = typeof emailRaw === "string" ? emailRaw.trim().toLowerCase() : "";
  // Só falhas contam: quem acerta a senha nunca é bloqueado por quem erra do mesmo IP.
  const pairKey = `login:${ip}:${email}`;
  if (isRateLimited(`login:${ip}`, 20, 15 * 60_000) || isRateLimited(pairKey, 5, 15 * 60_000)) {
    throw new AppError("rate_limited", 429, "Muitas tentativas. Aguarde alguns minutos e tente de novo.");
  }
  const row = typeof password === "string" && email ? get<User & { password_hash: string }>("SELECT * FROM users WHERE email = ?", email) : undefined;
  // Sempre gasta um scrypt, exista o usuário ou não: tempo e mensagem iguais.
  const ok = await verifyPassword(typeof password === "string" ? password : "", row?.password_hash ?? (await dummyHash()));
  if (!row || !ok || !row.active) {
    rateHit(`login:${ip}`);
    rateHit(pairKey);
    audit({ type: "system", label: "login" }, "login.failed", "user", row?.id ?? null, { ip_scope: "omitido" });
    throw new AppError("invalid_credentials", 401, "E-mail ou senha incorretos.");
  }
  rateClear(pairKey);
  const token = randomToken(32);
  run("INSERT INTO sessions (user_id, token_hash, expires_at, created_at) VALUES (?,?,?,?)", row.id, sha256(token), addMs(SESSION_DAYS * 86_400_000), nowIso());
  run("DELETE FROM sessions WHERE expires_at < ?", nowIso());
  const user = publicUser(row);
  audit(userActor(user), "login", "user", user.id);
  return { token, user };
}

const publicUser = (r: User): User => ({ id: r.id, email: r.email, name: r.name, role: r.role, active: r.active });

export function userFromToken(token: string | null | undefined): User | null {
  if (!token) return null;
  const row = get<User>(
    "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1",
    sha256(token), nowIso(),
  );
  return row ? publicUser(row) : null;
}

export function logout(token: string | null | undefined) {
  if (!token) return;
  const u = userFromToken(token);
  run("DELETE FROM sessions WHERE token_hash = ?", sha256(token));
  if (u) audit(userActor(u), "logout", "user", u.id);
}

export const requireOwner = (u: User) => {
  if (u.role !== "owner") throw forbidden();
};

// ---- gestão de usuários (só dono) ----

const userInput = z.object({
  name: z.string().trim().min(1, "Informe o nome.").max(80),
  email: emailRule,
  role: z.enum(["owner", "seller"]),
  password: passwordRule,
});

const fieldErrors = (e: z.ZodError) => {
  const fields: Record<string, string> = {};
  for (const i of e.issues) fields[i.path.join(".")] ??= i.message;
  return new AppError("invalid", 400, Object.values(fields)[0] ?? "Dados inválidos.", fields);
};

export async function createUser(actor: User, raw: unknown): Promise<User> {
  requireOwner(actor);
  const p = userInput.safeParse(raw);
  if (!p.success) throw fieldErrors(p.error);
  if (get("SELECT 1 FROM users WHERE email = ?", p.data.email)) throw new AppError("email_taken", 409, "Já existe um usuário com este e-mail.", { email: "Já existe um usuário com este e-mail." });
  const hash = await hashPassword(p.data.password);
  const id = Number(run("INSERT INTO users (email, name, password_hash, role, created_at) VALUES (?,?,?,?,?)", p.data.email, p.data.name, hash, p.data.role, nowIso()).lastInsertRowid);
  audit(userActor(actor), "user.create", "user", id, { role: p.data.role });
  return get<User>("SELECT * FROM users WHERE id = ?", id)!;
}

export function listUsers(actor: User): User[] {
  requireOwner(actor);
  return all<User>("SELECT id, email, name, role, active FROM users ORDER BY name");
}

/** Dono muda papel/ativo. Nunca remove o último dono ativo. */
export function updateUser(actor: User, id: number, raw: { role?: unknown; active?: unknown; name?: unknown }): User {
  requireOwner(actor);
  const target = get<User>("SELECT * FROM users WHERE id = ?", id);
  if (!target) throw notFound("Usuário");
  const role = raw.role === undefined ? target.role : z.enum(["owner", "seller"]).parse(raw.role);
  const active = raw.active === undefined ? target.active : raw.active ? 1 : 0;
  const name = typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 80) : target.name;
  tx(() => {
    run("UPDATE users SET role = ?, active = ?, name = ? WHERE id = ?", role, active, name, id);
    const owners = get<{ c: number }>("SELECT COUNT(*) c FROM users WHERE role = 'owner' AND active = 1")!.c;
    if (owners === 0) throw new AppError("last_owner", 409, "Mantenha pelo menos um dono ativo.");
    if (!active) run("DELETE FROM sessions WHERE user_id = ?", id);
    audit(userActor(actor), "user.update", "user", id, { role, active });
  });
  return get<User>("SELECT * FROM users WHERE id = ?", id)!;
}

export async function changePassword(user: User, current: unknown, next: unknown) {
  const row = get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", user.id)!;
  if (typeof current !== "string" || !(await verifyPassword(current, row.password_hash))) throw new AppError("invalid_credentials", 400, "A senha atual não confere.", { current: "A senha atual não confere." });
  const p = passwordRule.safeParse(next);
  if (!p.success) throw fieldErrors(p.error);
  run("UPDATE users SET password_hash = ? WHERE id = ?", await hashPassword(p.data), user.id);
  audit(userActor(user), "password.change", "user", user.id);
}

// ---- recuperação de acesso ----

const RESET_MINUTES = 60;

/** Resposta idêntica exista ou não o e-mail; o link só sai por e-mail. */
export async function requestPasswordReset(emailRaw: unknown, ip: string, baseUrl: string): Promise<void> {
  if (!rateLimit(`reset:${ip}`, 5, 15 * 60_000)) throw new AppError("rate_limited", 429, "Muitas tentativas. Aguarde alguns minutos.");
  const email = typeof emailRaw === "string" ? emailRaw.trim().toLowerCase() : "";
  const user = email ? get<User>("SELECT * FROM users WHERE email = ? AND active = 1", email) : undefined;
  if (!user) return;
  const token = randomToken(32);
  run("INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?,?,?)", user.id, sha256(token), addMs(RESET_MINUTES * 60_000));
  audit({ type: "system", label: "recuperação" }, "password.reset_requested", "user", user.id);
  await sendMail({
    kind: "reset",
    to: user.email,
    subject: "Redefinição de senha",
    body: `Olá, ${user.name}.\n\nPara escolher uma nova senha, abra o link (vale ${RESET_MINUTES} minutos, uso único):\n${baseUrl}/redefinir/${token}\n\nSe não foi você, ignore esta mensagem.`,
  });
}

export async function confirmPasswordReset(token: unknown, password: unknown) {
  const p = passwordRule.safeParse(password);
  if (!p.success) throw fieldErrors(p.error);
  const row = typeof token === "string" ? get<{ id: number; user_id: number }>("SELECT id, user_id FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?", sha256(token), nowIso()) : undefined;
  if (!row) throw new AppError("invalid_token", 400, "Este link expirou ou já foi usado. Peça um novo em “Esqueci a senha”.");
  const hash = await hashPassword(p.data);
  tx(() => {
    run("UPDATE users SET password_hash = ? WHERE id = ?", hash, row.user_id);
    run("UPDATE password_resets SET used_at = ? WHERE id = ?", nowIso(), row.id);
    run("DELETE FROM sessions WHERE user_id = ?", row.user_id);
    audit({ type: "system", label: "recuperação" }, "password.reset", "user", row.user_id);
  });
}

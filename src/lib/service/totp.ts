import { randomBytes } from "node:crypto";
import type { Db } from "@/lib/db";
import { tx } from "@/lib/db";
import { nowIso } from "@/lib/clock";
import { secret as appSecret, sha256 } from "@/lib/crypto";
import { newTotpSecret, openSecret, otpauthUri, sealSecret, verifyTotp } from "@/lib/totp";
import { verifyPassword } from "./auth";
import { AppError, conflict } from "./errors";

type U = { email: string; password_hash: string; totp_secret: string; totp_enabled: number; totp_last_step: number };
const user = (db: Db, userId: string): U => {
  const u = db.prepare("SELECT email, password_hash, totp_secret, totp_enabled, totp_last_step FROM users WHERE id=?").get(userId) as U | undefined;
  if (!u) throw new AppError(404, "not_found");
  return u;
};

export const totpEnabled = (db: Db, userId: string): boolean => user(db, userId).totp_enabled === 1;

export function totpStatus(db: Db, userId: string): { enabled: boolean; recoveryLeft: number } {
  const enabled = totpEnabled(db, userId);
  const left = (db.prepare("SELECT count(*) AS n FROM recovery_codes WHERE user_id=? AND used_at IS NULL").get(userId) as { n: number }).n;
  return { enabled, recoveryLeft: enabled ? left : 0 };
}

/** Gera um segredo novo (ainda não ativo). Chamar de novo troca o segredo pendente. */
export function startTotpSetup(db: Db, userId: string, issuer: string): { secret: string; uri: string } {
  const u = user(db, userId);
  if (u.totp_enabled === 1) throw conflict("totp_already_enabled", "O autenticador já está ativo.");
  const s = newTotpSecret();
  db.prepare("UPDATE users SET totp_secret=?, totp_last_step=0 WHERE id=?").run(sealSecret(s, appSecret()), userId);
  return { secret: s, uri: otpauthUri(u.email, issuer, s) };
}

const newRecoveryCode = (): string => { const r = randomBytes(8).toString("hex").toUpperCase(); return `${r.slice(0, 5)}-${r.slice(5, 10)}`; };
const normCode = (c: string): string => c.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Confere o primeiro código, ativa e devolve os códigos de recuperação (só aparecem agora, em texto). */
export function enableTotp(db: Db, userId: string, code: string): string[] {
  return tx(db, () => {
    const u = user(db, userId);
    if (u.totp_enabled === 1) throw conflict("totp_already_enabled", "O autenticador já está ativo.");
    if (!u.totp_secret) throw new AppError(400, "totp_not_started", "Gere o segredo primeiro.");
    const step = verifyTotp(openSecret(u.totp_secret, appSecret()), code.trim(), Date.now(), 0);
    if (step === null) throw new AppError(403, "otp_invalid", "Código incorreto.");
    const codes = Array.from({ length: 8 }, newRecoveryCode);
    db.prepare("DELETE FROM recovery_codes WHERE user_id=?").run(userId);
    for (const c of codes) db.prepare("INSERT INTO recovery_codes (user_id, code_hash) VALUES (?,?)").run(userId, sha256(normCode(c)));
    db.prepare("UPDATE users SET totp_enabled=1, totp_last_step=? WHERE id=?").run(step, userId);
    return codes;
  });
}

/** Desativar exige a senha e um código válido (ou de recuperação). */
export function disableTotp(db: Db, userId: string, password: string, otp: string): void {
  tx(db, () => {
    const u = user(db, userId);
    if (!verifyPassword(password, u.password_hash)) throw new AppError(403, "password_wrong");
    requireOtp(db, userId, otp);
    db.prepare("UPDATE users SET totp_enabled=0, totp_secret='', totp_last_step=0 WHERE id=?").run(userId);
    db.prepare("DELETE FROM recovery_codes WHERE user_id=?").run(userId);
  });
}

/**
 * Exigido ao assinar/enviar quando o autenticador está ativo. Aceita o código de 6 dígitos (uso único por passo)
 * ou um código de recuperação (uso único). Devolve true se o autenticador foi usado.
 */
export function requireOtp(db: Db, userId: string, otp: string | undefined): boolean {
  const u = user(db, userId);
  if (u.totp_enabled !== 1) return false;
  const code = (otp ?? "").trim();
  if (!code) throw new AppError(403, "otp_required", "Informe o código do autenticador.");
  const step = verifyTotp(openSecret(u.totp_secret, appSecret()), code, Date.now(), u.totp_last_step);
  if (step !== null) {
    // UPDATE condicional: duas requisições com o mesmo código não passam as duas
    const r = db.prepare("UPDATE users SET totp_last_step=? WHERE id=? AND totp_last_step < ?").run(step, userId, step);
    if (r.changes === 1) return true;
    throw new AppError(403, "otp_invalid", "Código já usado.");
  }
  const h = sha256(normCode(code));
  const r = db.prepare("UPDATE recovery_codes SET used_at=? WHERE id=(SELECT id FROM recovery_codes WHERE user_id=? AND code_hash=? AND used_at IS NULL LIMIT 1)").run(nowIso(), userId, h);
  if (r.changes === 1) return true;
  throw new AppError(403, "otp_invalid", "Código incorreto.");
}

import { describe, expect, it } from "vitest";
import { AppError, hashPassword, verifyPassword, resetRateLimits, truncateIp } from "@/lib/server/core";
import { changePassword, confirmPasswordReset, createUser, login, logout, parseCookie, requestPasswordReset, sessionCookie, updateUser, userFromToken } from "@/lib/server/auth";
import { run } from "@/lib/server/db";
import { PASSWORD, freezeAt, makeUser, one, rows, freshDb } from "./db-helpers";

freshDb();

describe("senha", () => {
  it("scrypt com sal: dois hashes da mesma senha diferem e ambos verificam", async () => {
    const a = await hashPassword("uma-senha-longa");
    const b = await hashPassword("uma-senha-longa");
    expect(a).not.toBe(b);
    expect(a.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("uma-senha-longa", a)).toBe(true);
    expect(await verifyPassword("outra-senha", a)).toBe(false);
    expect(await verifyPassword("x", "lixo")).toBe(false);
  });
});

describe("login e sessão", () => {
  it("entra, resolve o usuário pelo token e sai", async () => {
    const u = await makeUser("owner", "Marina Prado");
    const { token } = await login(u.email, PASSWORD, "1.1.1.1");
    expect(userFromToken(token)?.id).toBe(u.id);
    // o banco guarda só o hash do token
    expect(rows("SELECT token_hash FROM sessions").every((r) => r.token_hash !== token)).toBe(true);
    logout(token);
    expect(userFromToken(token)).toBeNull();
  });

  it("mesma mensagem para e-mail inexistente e senha errada (sem enumeração)", async () => {
    const u = await makeUser("seller", "Rafael Teixeira");
    const a = await login(u.email, "errada-errada", "2.2.2.2").catch((e: AppError) => e);
    const b = await login("ninguem@exemplo.com.br", "errada-errada", "2.2.2.2").catch((e: AppError) => e);
    expect(a).toBeInstanceOf(AppError);
    expect(b).toBeInstanceOf(AppError);
    expect((a as AppError).message).toBe((b as AppError).message);
    expect((a as AppError).status).toBe(401);
  });

  it("bloqueia após 5 tentativas erradas para o mesmo e-mail e IP", async () => {
    const u = await makeUser("seller", "Rafael Teixeira");
    for (let i = 0; i < 5; i++) await login(u.email, "errada-errada", "3.3.3.3").catch(() => null);
    const e = (await login(u.email, PASSWORD, "3.3.3.3").catch((x) => x)) as AppError;
    expect(e.status).toBe(429);
    resetRateLimits();
    expect((await login(u.email, PASSWORD, "3.3.3.3")).token).toBeTruthy();
  });

  it("logins corretos repetidos nunca disparam o bloqueio", async () => {
    const u = await makeUser("seller", "Rafael Teixeira");
    for (let i = 0; i < 12; i++) expect((await login(u.email, PASSWORD, "5.5.5.5")).token).toBeTruthy();
  });

  it("usuário inativo não entra e a sessão cai", async () => {
    const owner = await makeUser("owner", "Marina Prado");
    const u = await makeUser("seller", "Rafael Teixeira");
    const { token } = await login(u.email, PASSWORD, "4.4.4.4");
    updateUser(owner, u.id, { active: false });
    expect(userFromToken(token)).toBeNull();
    expect(((await login(u.email, PASSWORD, "4.4.4.4").catch((x) => x)) as AppError).status).toBe(401);
  });

  it("sessão expira em 7 dias", async () => {
    const u = await makeUser("seller", "Rafael Teixeira");
    freezeAt("2026-12-01T10:00:00Z");
    const { token } = await login(u.email, PASSWORD, "5.5.5.5");
    freezeAt("2026-12-07T10:00:00Z");
    expect(userFromToken(token)).not.toBeNull();
    freezeAt("2026-12-09T10:00:00Z");
    expect(userFromToken(token)).toBeNull();
  });

  it("cookie: HttpOnly, SameSite=Lax, Secure em produção", () => {
    const c = sessionCookie("abc", 60);
    expect(c).toContain("HttpOnly");
    expect(c).toContain("SameSite=Lax");
    expect(parseCookie("a=1; pp_session=abc%20d; b=2", "pp_session")).toBe("abc d");
    const prev = process.env.NODE_ENV;
    (process.env as Record<string, string>).NODE_ENV = "production";
    expect(sessionCookie("abc", 60)).toContain("Secure");
    (process.env as Record<string, string>).NODE_ENV = prev!;
  });
});

describe("papéis e usuários", () => {
  it("vendedor não cria usuário; dono cria; e-mail duplicado é recusado", async () => {
    const owner = await makeUser("owner", "Marina Prado");
    const seller = await makeUser("seller", "Rafael Teixeira");
    await expect(createUser(seller, { name: "X Y", email: "x@exemplo.com.br", role: "seller", password: PASSWORD })).rejects.toMatchObject({ status: 403 });
    const created = await createUser(owner, { name: "Ana Souza", email: "ANA@exemplo.com.br", role: "seller", password: PASSWORD });
    expect(created.email).toBe("ana@exemplo.com.br");
    await expect(createUser(owner, { name: "Ana 2", email: "ana@exemplo.com.br", role: "seller", password: PASSWORD })).rejects.toMatchObject({ code: "email_taken" });
    await expect(createUser(owner, { name: "Curta", email: "c@exemplo.com.br", role: "seller", password: "curta" })).rejects.toMatchObject({ status: 400 });
  });

  it("nunca deixa o sistema sem dono ativo", async () => {
    const owner = await makeUser("owner", "Marina Prado");
    expect(() => updateUser(owner, owner.id, { role: "seller" })).toThrowError(/pelo menos um dono/);
    expect(one<{ role: string }>("SELECT role FROM users WHERE id = ?", owner.id).role).toBe("owner");
  });

  it("troca de senha exige a atual", async () => {
    const u = await makeUser("seller", "Rafael Teixeira");
    await expect(changePassword(u, "errada", "nova-senha-123")).rejects.toMatchObject({ code: "invalid_credentials" });
    await changePassword(u, PASSWORD, "nova-senha-123");
    expect((await login(u.email, "nova-senha-123", "6.6.6.6")).token).toBeTruthy();
  });
});

describe("recuperação de acesso", () => {
  it("manda link por e-mail, uso único, derruba sessões", async () => {
    const u = await makeUser("seller", "Rafael Teixeira");
    const { token: sess } = await login(u.email, PASSWORD, "7.7.7.7");
    await requestPasswordReset(u.email, "7.7.7.7", "http://app.test");
    const mail = one<{ body: string; to_addr: string }>("SELECT * FROM outbox WHERE kind = 'reset'");
    expect(mail.to_addr).toBe(u.email);
    const token = /redefinir\/([\w-]+)/.exec(mail.body)![1]!;
    await confirmPasswordReset(token, "senha-nova-456");
    expect(userFromToken(sess)).toBeNull();
    await expect(confirmPasswordReset(token, "outra-senha-789")).rejects.toMatchObject({ code: "invalid_token" });
    expect((await login(u.email, "senha-nova-456", "7.7.7.7")).token).toBeTruthy();
  });

  it("não revela se o e-mail existe e não manda nada para inexistente", async () => {
    await requestPasswordReset("ninguem@exemplo.com.br", "8.8.8.8", "http://app.test");
    expect(rows("SELECT * FROM outbox")).toHaveLength(0);
  });

  it("link expira em 60 minutos", async () => {
    const u = await makeUser("seller", "Rafael Teixeira");
    freezeAt("2026-12-01T10:00:00Z");
    await requestPasswordReset(u.email, "9.9.9.9", "http://app.test");
    const token = /redefinir\/([\w-]+)/.exec(one<{ body: string }>("SELECT body FROM outbox").body)![1]!;
    freezeAt("2026-12-01T11:01:00Z");
    await expect(confirmPasswordReset(token, "senha-nova-456")).rejects.toMatchObject({ code: "invalid_token" });
    run("UPDATE password_resets SET expires_at = '2999-01-01'");
  });
});

it("IP truncado: /24 em IPv4 e /48 em IPv6", () => {
  expect(truncateIp("203.0.113.77")).toBe("203.0.113.0");
  expect(truncateIp("2001:db8:abcd:1234::1")).toBe("2001:db8:abcd::");
  expect(truncateIp("")).toBe("desconhecido");
});

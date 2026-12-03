import { ZodError } from "zod";
import { AppError, clientIp, log } from "./core";
import { parseCookie, SESSION_COOKIE, userFromToken, type User } from "./auth";
import { forbidden } from "./core";

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });

export const MAX_BODY = 200_000;

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY) throw new AppError("payload_too_large", 413, "O corpo da requisição é grande demais.");
  const text = await req.text();
  if (text.length > MAX_BODY) throw new AppError("payload_too_large", 413, "O corpo da requisição é grande demais.");
  if (!text) return {};
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    throw new AppError("invalid_json", 400, "JSON inválido.");
  }
}

export const sessionToken = (req: Request) => parseCookie(req.headers.get("cookie"), SESSION_COOKIE);

/**
 * Proteção CSRF para métodos que alteram estado: o cookie é SameSite=Lax e, além disso, o Origin
 * (quando o navegador envia) precisa ser o mesmo host da requisição.
 */
export function checkOrigin(req: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let ok = false;
  try {
    ok = !!host && new URL(origin).host === host;
  } catch {
    ok = false;
  }
  if (!ok) throw new AppError("bad_origin", 403, "Origem da requisição não permitida.");
}

export interface Ctx<P = Record<string, string>> {
  req: Request;
  user: User;
  params: P;
}

type Handler<P> = (c: Ctx<P>) => Promise<Response | unknown> | Response | unknown;

function fail(e: unknown, req: Request): Response {
  if (e instanceof AppError) return json({ error: e.code, message: e.message, fields: e.fields }, e.status);
  if (e instanceof ZodError) return json({ error: "invalid", message: "Dados inválidos.", fields: Object.fromEntries(e.issues.map((i) => [i.path.join("."), i.message])) }, 400);
  log("error", "unhandled", { path: new URL(req.url).pathname, error: e instanceof Error ? e.message : String(e) });
  return json({ error: "internal", message: "Algo deu errado do nosso lado. Tente de novo; se persistir, avise o administrador." }, 500);
}

/** Envolve um route handler autenticado: sessão, papel, CSRF, JSON de erro uniforme. */
export function route<P = Record<string, string>>(opts: { role?: "any" | "owner" }, fn: Handler<P>) {
  return async (req: Request, ctx?: { params: Promise<P> }): Promise<Response> => {
    try {
      checkOrigin(req);
      const user = userFromToken(sessionToken(req));
      if (!user) throw new AppError("unauthenticated", 401, "Sessão expirada. Entre de novo.");
      if (opts.role === "owner" && user.role !== "owner") throw forbidden();
      const out = await fn({ req, user, params: (await ctx?.params) ?? ({} as P) });
      return out instanceof Response ? out : json(out ?? { ok: true });
    } catch (e) {
      return fail(e, req);
    }
  };
}

/** Rota pública (sem sessão): mesma proteção de origem e erros. */
export function publicRoute<P = Record<string, string>>(fn: (c: { req: Request; params: P; ip: string }) => Promise<Response | unknown> | Response | unknown) {
  return async (req: Request, ctx?: { params: Promise<P> }): Promise<Response> => {
    try {
      checkOrigin(req);
      const out = await fn({ req, params: (await ctx?.params) ?? ({} as P), ip: clientIp(req) });
      return out instanceof Response ? out : json(out ?? { ok: true });
    } catch (e) {
      return fail(e, req);
    }
  };
}

export const intParam = (v: string | undefined) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new AppError("not_found", 404, "Registro não encontrado.");
  return n;
};

export const origin = (req: Request) => (process.env.APP_URL ?? new URL(req.url).origin).replace(/\/$/, "");

export const query = (req: Request) => Object.fromEntries(new URL(req.url).searchParams) as Record<string, string>;

/** Do Not Track / Global Privacy Control. */
export const wantsNoTracking = (req: Request) => req.headers.get("dnt") === "1" || req.headers.get("sec-gpc") === "1";

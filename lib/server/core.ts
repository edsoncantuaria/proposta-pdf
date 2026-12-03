import { createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number, opts: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>;

/** Erro de domínio: o código vai para a UI, a mensagem diz o que fazer. */
export class AppError extends Error {
  constructor(
    public code: string,
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const notFound = (what = "Registro") => new AppError("not_found", 404, `${what} não encontrad${/^(Proposta|Versão|Tabela)/.test(what) ? "a" : "o"}.`);
export const forbidden = () => new AppError("forbidden", 403, "Você não tem permissão para esta ação.");

/** Relógio injetável: testes e jobs fixam o "agora". */
export const clock = {
  /** PP_FIXED_NOW só existe para os testes e2e e a regressão visual (datas estáveis); nunca em produção. */
  now: () => (process.env.PP_FIXED_NOW ? new Date(process.env.PP_FIXED_NOW) : new Date()),
};
export const nowIso = () => clock.now().toISOString();
export const todayIso = () => clock.now().toISOString().slice(0, 10);

export function log(level: "info" | "warn" | "error", msg: string, fields: Record<string, unknown> = {}) {
  if (process.env.VITEST) return;
  const line = JSON.stringify({ t: new Date().toISOString(), level, msg, ...fields });
  (level === "error" ? console.error : console.log)(line);
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const randomToken = (bytes = 24) => randomBytes(bytes).toString("base64url");

/** JSON com chaves ordenadas: o mesmo objeto sempre gera os mesmos bytes (base do hash do documento). */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    return `{${Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJson(o[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 32, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, r, p, salt, key] = stored.split("$");
  if (alg !== "scrypt" || !n || !r || !p || !salt || !key) return false;
  const expected = Buffer.from(key, "base64");
  const got = await scrypt(password, Buffer.from(salt, "base64"), expected.length, { N: Number(n), r: Number(r), p: Number(p), maxmem: SCRYPT.maxmem });
  return got.length === expected.length && timingSafeEqual(got, expected);
}

/** Hash fictício para gastar o mesmo tempo quando o e-mail não existe (sem enumeração de usuários). */
let dummy: Promise<string> | null = null;
export const dummyHash = () => (dummy ??= hashPassword("senha-inexistente-0000"));

/** IPv4 → /24, IPv6 → /48. É tudo que se guarda do endereço em claro. */
export function truncateIp(ip: string): string {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return ip.replace(/\.\d+$/, ".0");
  if (ip.includes(":")) {
    const parts = ip.split(":");
    return `${parts.slice(0, 3).join(":")}::`;
  }
  return "desconhecido";
}

export const hmac = (secret: string, data: string) => createHmac("sha256", secret).update(data).digest("hex");

export function clientIp(req: Request): string {
  const h = req.headers;
  const raw = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "";
  return raw.trim().slice(0, 45) || "desconhecido";
}

/** Janela deslizante em memória: suficiente para uma instância única (limite documentado). */
const buckets = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.every((t) => now - t >= windowMs)) buckets.delete(k);
  return true;
}
export const resetRateLimits = () => buckets.clear();

/** Só consulta (não registra): usado onde apenas falhas contam, como no login. */
export function isRateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  return (buckets.get(key) ?? []).filter((t) => now - t < windowMs).length >= max;
}
export function rateHit(key: string) {
  const hits = buckets.get(key) ?? [];
  hits.push(Date.now());
  buckets.set(key, hits);
}
export const rateClear = (key: string) => buckets.delete(key);

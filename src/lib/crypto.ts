import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";

export const newId = (): string => randomUUID();
/** 128 bits de entropia, seguro para URL. */
export const newToken = (): string => randomBytes(16).toString("base64url");
export const sha256 = (s: string): string => createHash("sha256").update(s).digest("hex");

export function secret(): string {
  const s = process.env.BRIO_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === "production") throw new Error("BRIO_SECRET (mínimo 16 caracteres) é obrigatório em produção");
  return "dev-only-secret-not-for-production";
}

export const hashIp = (ip: string): string => createHmac("sha256", secret()).update(ip).digest("hex").slice(0, 32);

/** Ordena as chaves recursivamente para o hash do documento ser estável. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(v);
}

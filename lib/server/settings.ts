import { randomToken } from "./core";
import { get, run } from "./db";
import { z } from "zod";

export const getSetting = (key: string) => get<{ value: string }>("SELECT value FROM settings WHERE key = ?", key)?.value;
export const setSetting = (key: string, value: string) =>
  run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);

/** Segredo do app (HMAC de IP): gerado no primeiro uso e guardado no banco; APP_SECRET sobrescreve. */
export function appSecret(): string {
  if (process.env.APP_SECRET) return process.env.APP_SECRET;
  let s = getSetting("secret");
  if (!s) setSetting("secret", (s = randomToken(32)));
  return s;
}

export const companySchema = z.object({
  name: z.string().trim().min(1, "Informe o nome da empresa").max(80),
  email: z.string().trim().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "E-mail inválido").max(120),
  phone: z.string().trim().max(40),
  taxId: z.string().trim().max(32),
  palette: z.enum(["paper", "ink"]),
});
export type Company = z.infer<typeof companySchema>;

const DEFAULT_COMPANY: Company = { name: "Minha empresa", email: "contato@exemplo.com.br", phone: "", taxId: "", palette: "paper" };

export function getCompany(): Company {
  const raw = getSetting("company");
  if (!raw) return DEFAULT_COMPANY;
  const parsed = companySchema.safeParse(JSON.parse(raw));
  return parsed.success ? parsed.data : DEFAULT_COMPANY;
}
export const saveCompany = (c: Company) => setSetting("company", JSON.stringify(c));

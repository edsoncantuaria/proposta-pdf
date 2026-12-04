import { isCnpj } from "./br";
import { AppError } from "./service/errors";

/** Consulta pública de CNPJ (dados da Receita Federal via BrasilAPI), com cache em memória por 24 h. */
export type Company = { cnpj: string; razaoSocial: string; nomeFantasia: string; situacao: string; municipio: string; uf: string };

const TTL_MS = 24 * 3600 * 1000;
const cache = new Map<string, { at: number; value: Company | null }>();
export const resetCnpjCache = (): void => cache.clear();

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;
const apiUrl = () => process.env.BRIO_CNPJ_API_URL ?? "https://brasilapi.com.br/api/cnpj/v1";

export async function lookupCnpj(raw: string, fetcher: Fetcher = fetch, now = Date.now()): Promise<Company | null> {
  const d = raw.replace(/\D+/g, "");
  if (!isCnpj(d)) throw new AppError(422, "invalid_cnpj");
  const hit = cache.get(d);
  if (hit && now - hit.at < TTL_MS) return hit.value;

  let res: Response;
  try {
    res = await fetcher(`${apiUrl()}/${d}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(6000) });
  } catch {
    throw new AppError(503, "cnpj_unavailable");
  }
  if (res.status === 404) {
    cache.set(d, { at: now, value: null });
    return null;
  }
  if (!res.ok) throw new AppError(503, "cnpj_unavailable");

  const j = (await res.json()) as Record<string, unknown>;
  const s = (k: string) => (typeof j[k] === "string" ? (j[k] as string) : "");
  const value: Company = {
    cnpj: d,
    razaoSocial: s("razao_social"),
    nomeFantasia: s("nome_fantasia"),
    situacao: s("descricao_situacao_cadastral"),
    municipio: s("municipio"),
    uf: s("uf"),
  };
  cache.set(d, { at: now, value });
  return value;
}

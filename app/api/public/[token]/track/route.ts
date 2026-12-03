import { userFromToken } from "@/lib/server/auth";
import { publicRoute, readJson, sessionToken, wantsNoTracking } from "@/lib/server/http";
import { clientIp, AppError } from "@/lib/server/core";
import { trackOpen, trackProgress } from "@/lib/server/public";

export const runtime = "nodejs";

/**
 * POST {} → abre a leitura; POST { viewId, sections: { resumo: ms } } → soma o tempo.
 * Quem está logado (o próprio vendedor conferindo o link) não conta como cliente.
 */
export const POST = publicRoute<{ token: string }>(async ({ req, params, ip }) => {
  if (userFromToken(sessionToken(req))) return { ignored: true };
  const ctx = { ip: clientIp(req) || ip, ua: req.headers.get("user-agent") ?? "", dnt: wantsNoTracking(req) };
  const b = await readJson(req);
  if (typeof b.viewId === "string") return trackProgress(params.token, b.viewId, b.sections, ctx);
  const r = await trackOpen(params.token, ctx);
  if (!r) throw new AppError("not_open", 409, "Esta proposta não está aberta.");
  return r;
});

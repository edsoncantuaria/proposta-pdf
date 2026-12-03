import { getDb } from "@/lib/db";
import { baseUrl, body, json, route } from "@/lib/http";
import { limits } from "@/lib/ratelimit";
import { requestReset } from "@/lib/service/auth";

// Sempre a mesma resposta, exista o e-mail ou não.
export const POST = route(async (req) => {
  const b = await body<{ email?: string }>(req);
  await requestReset(getDb(), String(b.email ?? ""), baseUrl(req));
  return json({ ok: true });
}, { limit: { key: "forgot", max: limits.login, windowMs: 600_000 } });

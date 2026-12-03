import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { disableTotp } from "@/lib/service/totp";
import { limits } from "@/lib/ratelimit";

export const POST = route(async (req, { session }) => {
  const b = await body<{ password?: string; code?: string }>(req);
  disableTotp(getDb(), session!.userId, String(b.password ?? ""), String(b.code ?? ""));
  return json({ ok: true });
}, { auth: true, limit: { key: "totp", max: limits.login, windowMs: 60_000 } });

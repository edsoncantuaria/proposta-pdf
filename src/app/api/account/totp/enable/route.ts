import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { enableTotp } from "@/lib/service/totp";
import { limits } from "@/lib/ratelimit";

export const POST = route(async (req, { session }) => {
  const b = await body<{ code?: string }>(req);
  return json({ recoveryCodes: enableTotp(getDb(), session!.userId, String(b.code ?? "")) });
}, { auth: true, limit: { key: "totp", max: limits.login, windowMs: 60_000 } });

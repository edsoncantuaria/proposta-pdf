import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { limits } from "@/lib/ratelimit";
import { resetPassword } from "@/lib/service/auth";

export const POST = route(async (req) => {
  const b = await body<{ token?: string; password?: string }>(req);
  resetPassword(getDb(), String(b.token ?? ""), String(b.password ?? ""));
  return json({ ok: true });
}, { limit: { key: "reset", max: limits.login, windowMs: 600_000 } });

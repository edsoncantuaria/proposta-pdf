import { getDb } from "@/lib/db";
import { body, json, route, startSession } from "@/lib/http";
import { limits } from "@/lib/ratelimit";
import { login } from "@/lib/service/auth";

export const POST = route(async (req) => {
  const b = await body<{ email?: string; password?: string }>(req);
  const { userId } = login(getDb(), String(b.email ?? ""), String(b.password ?? ""));
  await startSession(userId);
  return json({ ok: true });
}, { limit: { key: "login", max: limits.login, windowMs: 600_000 } });

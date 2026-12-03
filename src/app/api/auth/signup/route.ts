import { getDb } from "@/lib/db";
import { body, json, route, startSession } from "@/lib/http";
import { limits } from "@/lib/ratelimit";
import { signup } from "@/lib/service/auth";

export const POST = route(async (req) => {
  const { userId } = signup(getDb(), await body(req));
  await startSession(userId);
  return json({ ok: true }, 201);
}, { limit: { key: "signup", max: limits.signup, windowMs: 3_600_000 } });

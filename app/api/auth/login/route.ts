import { login, sessionCookie, SESSION_DAYS } from "@/lib/server/auth";
import { checkOrigin, json, publicRoute, readJson } from "@/lib/server/http";

export const runtime = "nodejs";

export const POST = publicRoute(async ({ req, ip }) => {
  checkOrigin(req);
  const body = await readJson(req);
  const { token, user } = await login(body.email, body.password, ip);
  return json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } }, 200, { "set-cookie": sessionCookie(token, SESSION_DAYS * 86_400) });
});

import { logout, sessionCookie } from "@/lib/server/auth";
import { json, publicRoute, sessionToken } from "@/lib/server/http";

export const runtime = "nodejs";

export const POST = publicRoute(({ req }) => {
  logout(sessionToken(req));
  return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
});

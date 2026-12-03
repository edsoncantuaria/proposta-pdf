import { confirmPasswordReset } from "@/lib/server/auth";
import { publicRoute, readJson } from "@/lib/server/http";

export const runtime = "nodejs";

export const POST = publicRoute(async ({ req }) => {
  const body = await readJson(req);
  await confirmPasswordReset(body.token, body.password);
  return { ok: true };
});

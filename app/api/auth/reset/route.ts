import { requestPasswordReset } from "@/lib/server/auth";
import { origin, publicRoute, readJson } from "@/lib/server/http";

export const runtime = "nodejs";

/** Resposta idêntica exista ou não o e-mail. */
export const POST = publicRoute(async ({ req, ip }) => {
  const body = await readJson(req);
  await requestPasswordReset(body.email, ip, origin(req));
  return { ok: true, message: "Se o e-mail estiver cadastrado, enviamos um link para redefinir a senha." };
});

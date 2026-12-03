import { SESSION_COOKIE } from "@/lib/server/auth";
import { json, route } from "@/lib/server/http";
import { seedDemo } from "@/lib/server/seed";

export const runtime = "nodejs";

/** Restaura os dados de demonstração. Só dono; desligado com ALLOW_DEMO_RESET=0 (instância com dados reais). */
export const POST = route({ role: "owner" }, async () => {
  if (process.env.ALLOW_DEMO_RESET === "0") return json({ error: "disabled", message: "Esta instância não permite restaurar o demo." }, 403);
  await seedDemo({ reset: true });
  // Todas as sessões caem junto com os usuários: o cliente precisa entrar de novo.
  return json({ ok: true }, 200, { "set-cookie": `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` });
});

// Job interno: expira propostas vencidas a cada 10 minutos. A leitura também confere, então não depende só dele.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getDb } = await import("@/lib/db");
  const { expireDue } = await import("@/lib/service/proposals");
  const tick = () => {
    try {
      expireDue(getDb());
    } catch (e) {
      console.error("job de expiração falhou", e);
    }
  };
  setInterval(tick, 10 * 60_000).unref();
  tick();
}

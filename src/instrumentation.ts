// Job interno: expira propostas vencidas, atualiza boletos vencidos e dispara lembretes automáticos a cada 10 minutos.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getDb } = await import("@/lib/db");
  const { expireDue } = await import("@/lib/service/proposals");
  const { overdueSweep } = await import("@/lib/service/charges");
  const { runAutoReminders } = await import("@/lib/service/notifications");
  const tick = () => {
    try {
      const db = getDb();
      expireDue(db);
      overdueSweep(db);
      const base = process.env.BRIO_BASE_URL ?? "http://localhost:3000";
      void runAutoReminders(db, base).catch(() => {});
    } catch (e) {
      console.error("job interno falhou", e);
    }
  };
  setInterval(tick, 10 * 60_000).unref();
  tick();
}

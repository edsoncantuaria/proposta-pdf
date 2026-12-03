/** Na subida do servidor Node: migra o banco, popula o demo no primeiro uso e liga o job agendado. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { db } = await import("./lib/server/db");
  db();
  const { ensureSeed } = await import("./lib/server/seed");
  await ensureSeed();
  const { startScheduler } = await import("./lib/server/scheduler");
  startScheduler();
}

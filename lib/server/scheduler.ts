import { log, nowIso } from "./core";
import { run } from "./db";
import { purgeOldViews, runFollowUps } from "./followups";
import { expireDue } from "./proposals";

const g = globalThis as unknown as { __sched?: NodeJS.Timeout };

export const baseUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

export async function tick() {
  try {
    const expired = expireDue();
    const sent = await runFollowUps(baseUrl());
    const purged = new Date().getUTCHours() === 3 ? purgeOldViews() : 0;
    run("INSERT INTO job_state (name, last_run_at, last_result) VALUES ('tick', ?, ?) ON CONFLICT(name) DO UPDATE SET last_run_at = excluded.last_run_at, last_result = excluded.last_result", nowIso(), JSON.stringify({ expired, sent, purged }));
    if (expired || sent || purged) log("info", "job", { expired, sent, purged });
  } catch (e) {
    log("error", "job_failed", { error: e instanceof Error ? e.message : String(e) });
  }
}

/** Job agendado no próprio processo (uma instância): a cada minuto. SCHEDULER=off desliga. */
export function startScheduler() {
  if (g.__sched || process.env.SCHEDULER === "off") return;
  g.__sched = setInterval(() => void tick(), 60_000);
  g.__sched.unref();
  void tick();
}

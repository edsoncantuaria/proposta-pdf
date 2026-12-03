import pkg from "../../package.json";
import { get } from "@/lib/server/db";

export const dynamic = "force-dynamic";

/** Para o card do site e o monitoramento: 200 + versão; 503 se o banco não responde. */
export function GET() {
  try {
    const db = get<{ ok: number }>("SELECT 1 AS ok")?.ok === 1;
    const job = get<{ last_run_at: string }>("SELECT last_run_at FROM job_state WHERE name = 'tick'")?.last_run_at ?? null;
    return Response.json({ status: db ? "ok" : "degraded", name: pkg.name, version: pkg.version, db, lastJobAt: job }, { status: db ? 200 : 503, headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ status: "error", name: pkg.name, version: pkg.version, db: false }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}

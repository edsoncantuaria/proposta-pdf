import pkg from "../../package.json";

export const dynamic = "force-dynamic";

/** Para o card do site e o monitoramento: 200 + versão. */
export function GET() {
  return Response.json({ status: "ok", name: pkg.name, version: pkg.version }, { headers: { "cache-control": "no-store" } });
}

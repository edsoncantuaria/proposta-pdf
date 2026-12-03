import { clientIp } from "@/lib/server/core";
import { publicRoute, readJson, wantsNoTracking } from "@/lib/server/http";
import { acceptProposal } from "@/lib/server/public";

export const runtime = "nodejs";

export const POST = publicRoute<{ token: string }>(async ({ req, params }) => {
  const r = await acceptProposal(params.token, await readJson(req), { ip: clientIp(req), ua: "", dnt: wantsNoTracking(req) });
  return { already: r.already, docHash: r.acceptance.doc_hash, totalCents: r.acceptance.total_cents, at: r.acceptance.created_at };
});

import { clientIp } from "@/lib/server/core";
import { publicRoute, readJson, wantsNoTracking } from "@/lib/server/http";
import { declineProposal } from "@/lib/server/public";

export const runtime = "nodejs";

export const POST = publicRoute<{ token: string }>(async ({ req, params }) => {
  const r = await declineProposal(params.token, await readJson(req), { ip: clientIp(req), ua: "", dnt: wantsNoTracking(req) });
  return { decision: r.decision };
});

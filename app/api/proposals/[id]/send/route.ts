import { intParam, origin, route } from "@/lib/server/http";
import { sendProposal } from "@/lib/server/proposals";

export const runtime = "nodejs";

export const POST = route<{ id: string }>({}, async ({ req, user, params }) => {
  const r = await sendProposal(user, intParam(params.id), origin(req));
  return { link: r.link, emailed: r.emailed, status: r.row.status };
});

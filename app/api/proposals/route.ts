import { json, query, readJson, route } from "@/lib/server/http";
import { createProposal, listProposals } from "@/lib/server/proposals";

export const runtime = "nodejs";

export const GET = route({}, ({ req, user }) => {
  const q = query(req);
  return listProposals(user, { ...q, sellerId: q.sellerId ? Number(q.sellerId) : undefined, clientId: q.clientId ? Number(q.clientId) : undefined });
});
export const POST = route({}, async ({ req, user }) => {
  const b = await readJson(req);
  return json(createProposal(user, { clientId: Number(b.clientId), templateId: b.templateId ? Number(b.templateId) : null, priceTableId: b.priceTableId ? Number(b.priceTableId) : null }), 201);
});

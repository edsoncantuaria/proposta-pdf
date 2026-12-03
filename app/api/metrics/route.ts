import { query, route } from "@/lib/server/http";
import { computeMetrics } from "@/lib/server/metrics";

export const runtime = "nodejs";

export const GET = route({}, ({ req, user }) => {
  const q = query(req);
  return computeMetrics(user, { from: q.from, to: q.to, sellerId: q.sellerId ? Number(q.sellerId) : undefined });
});

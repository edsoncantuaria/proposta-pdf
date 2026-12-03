import { intParam, query, route } from "@/lib/server/http";
import { diffVersions } from "@/lib/server/proposals";

export const runtime = "nodejs";

export const GET = route<{ id: string }>({}, ({ req, user, params }) => {
  const q = query(req);
  return diffVersions(user, intParam(params.id), intParam(q.from), intParam(q.to));
});

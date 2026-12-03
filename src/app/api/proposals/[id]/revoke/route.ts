import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { revokeLink } from "@/lib/service/proposals";

export const POST = route((_r, { session, params }) => {
  revokeLink(getDb(), session!.workspaceId, params.id);
  return json({ ok: true });
}, { auth: true });

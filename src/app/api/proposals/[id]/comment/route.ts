import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { replyComment } from "@/lib/service/proposals";

export const POST = route(async (req, { session, params }) => {
  const b = await body<{ body?: string }>(req);
  return json(replyComment(getDb(), session!.workspaceId, params.id, { body: String(b.body ?? "") }), 201);
}, { auth: true });

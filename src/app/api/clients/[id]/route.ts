import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { deleteClient, updateClient } from "@/lib/service/library";

export const PUT = route(async (req, { session, params }) => json(updateClient(getDb(), session!.workspaceId, params.id, await body(req))), { auth: true });
export const DELETE = route((_r, { session, params }) => {
  deleteClient(getDb(), session!.workspaceId, params.id);
  return json({ ok: true });
}, { auth: true });

import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { deleteTemplate } from "@/lib/service/library";

export const DELETE = route((_r, { session, params }) => {
  deleteTemplate(getDb(), session!.workspaceId, params.id);
  return json({ ok: true });
}, { auth: true });

import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { updateSettings } from "@/lib/service/library";

export const PUT = route(async (req, { session }) => {
  updateSettings(getDb(), session!.workspaceId, await body(req));
  return json({ ok: true });
}, { auth: true });

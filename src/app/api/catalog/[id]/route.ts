import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { deleteCatalogItem, updateCatalogItem } from "@/lib/service/library";

export const PUT = route(async (req, { session, params }) => json(updateCatalogItem(getDb(), session!.workspaceId, params.id, await body(req))), { auth: true });
export const DELETE = route((_r, { session, params }) => {
  deleteCatalogItem(getDb(), session!.workspaceId, params.id);
  return json({ ok: true });
}, { auth: true });

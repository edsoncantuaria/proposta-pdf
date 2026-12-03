import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { createCatalogItem, listCatalog } from "@/lib/service/library";

export const GET = route((_r, { session }) => json(listCatalog(getDb(), session!.workspaceId)), { auth: true });
export const POST = route(async (req, { session }) => json(createCatalogItem(getDb(), session!.workspaceId, await body(req)), 201), { auth: true });

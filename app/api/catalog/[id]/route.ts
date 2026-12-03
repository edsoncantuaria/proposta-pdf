import { updateItem } from "@/lib/server/catalog";
import { intParam, readJson, route } from "@/lib/server/http";

export const runtime = "nodejs";

export const PUT = route<{ id: string }>({}, async ({ req, user, params }) => updateItem(user, intParam(params.id), await readJson(req)));

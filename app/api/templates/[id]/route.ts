import { deleteTemplate, saveTemplate } from "@/lib/server/catalog";
import { intParam, readJson, route } from "@/lib/server/http";

export const runtime = "nodejs";
type P = { id: string };

export const PUT = route<P>({}, async ({ req, user, params }) => saveTemplate(user, { ...(await readJson(req)), id: intParam(params.id) }));
export const DELETE = route<P>({}, ({ user, params }) => deleteTemplate(user, intParam(params.id)));

import { getClient, setClientArchived, updateClient } from "@/lib/server/clients";
import { intParam, readJson, route } from "@/lib/server/http";

export const runtime = "nodejs";
type P = { id: string };

export const GET = route<P>({}, ({ user, params }) => getClient(user, intParam(params.id)));
export const PUT = route<P>({}, async ({ req, user, params }) => updateClient(user, intParam(params.id), await readJson(req)));
export const PATCH = route<P>({}, async ({ req, user, params }) => setClientArchived(user, intParam(params.id), (await readJson(req)).archived === true));

import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { createClient, listClients } from "@/lib/service/library";

export const GET = route((_r, { session }) => json(listClients(getDb(), session!.workspaceId)), { auth: true });
export const POST = route(async (req, { session }) => json(createClient(getDb(), session!.workspaceId, await body(req)), 201), { auth: true });

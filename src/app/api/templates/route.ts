import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { listTemplates } from "@/lib/service/library";

export const GET = route((_r, { session }) => json(listTemplates(getDb(), session!.workspaceId)), { auth: true });

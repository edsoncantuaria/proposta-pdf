import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { newVersion } from "@/lib/service/proposals";

export const POST = route((_r, { session, params }) => json(newVersion(getDb(), session!.workspaceId, params.id), 201), { auth: true });

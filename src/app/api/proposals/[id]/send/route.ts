import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { sendVersion } from "@/lib/service/proposals";

export const POST = route((_r, { session, params }) => json(sendVersion(getDb(), session!.workspaceId, params.id)), { auth: true });

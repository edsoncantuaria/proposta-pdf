import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { duplicateProposal } from "@/lib/service/proposals";

export const POST = route((_r, { session, params }) => json(duplicateProposal(getDb(), session!.workspaceId, params.id, session!.locale), 201), { auth: true });

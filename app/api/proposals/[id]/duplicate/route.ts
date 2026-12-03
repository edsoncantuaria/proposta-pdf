import { intParam, json, route } from "@/lib/server/http";
import { duplicateProposal } from "@/lib/server/proposals";

export const runtime = "nodejs";

export const POST = route<{ id: string }>({}, ({ user, params }) => json(duplicateProposal(user, intParam(params.id)), 201));

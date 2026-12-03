import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { getTemplate } from "@/lib/service/library";
import { createProposal, listProposals } from "@/lib/service/proposals";
import { emptyData } from "@/lib/types";

export const GET = route((_r, { session }) => json(listProposals(getDb(), session!.workspaceId)), { auth: true });

export const POST = route(async (req, { session }) => {
  const b = await body<{ templateId?: string; clientId?: string | null }>(req);
  const db = getDb();
  const ws = session!.workspaceId;
  const data = b.templateId ? getTemplate(db, ws, b.templateId).data : emptyData(session!.locale);
  return json(createProposal(db, ws, { clientId: b.clientId ?? null, data, locale: session!.locale }), 201);
}, { auth: true });

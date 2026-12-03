import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { deleteDraft, getProposal, listComments, listEvents, updateDraft } from "@/lib/service/proposals";
import type { ProposalData } from "@/lib/types";

export const GET = route((_r, { session, params }) => {
  const db = getDb();
  const ws = session!.workspaceId;
  return json({ proposal: getProposal(db, ws, params.id), events: listEvents(db, ws, params.id), comments: listComments(db, ws, params.id) });
}, { auth: true });

export const PUT = route(async (req, { session, params }) => {
  const b = await body<{ data: ProposalData; clientId?: string | null }>(req);
  return json(updateDraft(getDb(), session!.workspaceId, params.id, { data: b.data, clientId: b.clientId }));
}, { auth: true });

export const DELETE = route((_r, { session, params }) => {
  deleteDraft(getDb(), session!.workspaceId, params.id);
  return json({ ok: true });
}, { auth: true });

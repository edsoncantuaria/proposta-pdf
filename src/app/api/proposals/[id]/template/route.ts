import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { createTemplate } from "@/lib/service/library";
import { getProposal } from "@/lib/service/proposals";

export const POST = route(async (req, { session, params }) => {
  const b = await body<{ name?: string }>(req);
  const db = getDb();
  const p = getProposal(db, session!.workspaceId, params.id);
  const { snapshot: _s, ...data } = p.latest.data; // eslint-disable-line @typescript-eslint/no-unused-vars
  return json(createTemplate(db, session!.workspaceId, String(b.name ?? ""), data), 201);
}, { auth: true });

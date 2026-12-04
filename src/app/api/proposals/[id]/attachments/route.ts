import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { badRequest } from "@/lib/service/errors";
import { addAttachment, listAttachments } from "@/lib/service/attachments";

export const GET = route(async (_req, { session, params }) => {
  return json({ items: listAttachments(getDb(), session!.workspaceId, params.id) });
}, { auth: true });

export const POST = route(async (req, { session, params }) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw badRequest("invalid_pdf");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const item = addAttachment(getDb(), session!.workspaceId, params.id, { filename: file.name, bytes });
  return json({ item }, 201);
}, { auth: true });

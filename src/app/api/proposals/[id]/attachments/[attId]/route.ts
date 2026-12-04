import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { deleteAttachment, getAttachmentContent } from "@/lib/service/attachments";

export const GET = route(async (_req, { session, params }) => {
  const { bytes, filename } = getAttachmentContent(getDb(), session!.workspaceId, params.id, params.attId);
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
}, { auth: true });

export const DELETE = route(async (_req, { session, params }) => {
  deleteAttachment(getDb(), session!.workspaceId, params.id, params.attId);
  return json({ ok: true });
}, { auth: true });

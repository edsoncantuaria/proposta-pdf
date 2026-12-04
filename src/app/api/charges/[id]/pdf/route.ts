import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { badRequest } from "@/lib/service/errors";
import { attachChargePdf, getChargePdf } from "@/lib/service/charges";

export const GET = route(async (_req, { session, params }) => {
  const { bytes, filename } = getChargePdf(getDb(), session!.workspaceId, params.id);
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
}, { auth: true });

export const POST = route(async (req, { session, params }) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw badRequest("invalid_pdf");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const charge = attachChargePdf(getDb(), session!.workspaceId, params.id, { filename: file.name, bytes });
  return json({ charge });
}, { auth: true });

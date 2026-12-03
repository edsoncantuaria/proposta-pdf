import { renderProposalPdf } from "@/lib/server/documents";
import { intParam, query, route } from "@/lib/server/http";

export const runtime = "nodejs";

export const GET = route<{ id: string }>({}, async ({ req, user, params }) => {
  const v = query(req).version;
  const { pdf, fileName } = await renderProposalPdf(user, intParam(params.id), v ? Number(v) : undefined);
  return new Response(new Uint8Array(pdf), { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${fileName}"`, "cache-control": "no-store" } });
});

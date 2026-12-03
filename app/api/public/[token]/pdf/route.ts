import { AppError, rateLimit, clientIp } from "@/lib/server/core";
import { renderRowPdf } from "@/lib/server/documents";
import { publicRoute } from "@/lib/server/http";
import { get } from "@/lib/server/db";
import type { ProposalRow } from "@/lib/server/proposals";

export const runtime = "nodejs";

/** PDF da versão enviada (com o carimbo de aceite quando houver). */
export const GET = publicRoute<{ token: string }>(async ({ req, params }) => {
  if (!rateLimit(`pdf:${clientIp(req)}`, 20, 60_000)) throw new AppError("rate_limited", 429, "Muitos downloads em pouco tempo. Aguarde um minuto.");
  const row = get<ProposalRow>("SELECT * FROM proposals WHERE public_token = ?", params.token);
  if (!row || !row.sent_version) throw new AppError("not_found", 404, "Proposta não encontrada.");
  const { pdf, fileName } = await renderRowPdf(row, row.sent_version);
  return new Response(new Uint8Array(pdf), { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${fileName}"`, "cache-control": "no-store" } });
});

import { audit, userActor } from "@/lib/server/audit";
import { reais, toCsv } from "@/lib/server/csv";
import { query, route } from "@/lib/server/http";
import { exportProposals } from "@/lib/server/proposals";

export const runtime = "nodejs";

export const GET = route({}, ({ req, user }) => {
  const q = query(req);
  const rows = exportProposals(user, { ...q, sellerId: q.sellerId ? Number(q.sellerId) : undefined, clientId: q.clientId ? Number(q.clientId) : undefined });
  audit(userActor(user), "export.proposals", "proposal", null, { linhas: rows.length });
  const csv = toCsv(
    ["Número", "Título", "Cliente", "Vendedor", "Status", "Valor (R$)", "Versão enviada", "Criada em", "Enviada em", "Primeira abertura", "Encerrada em", "Válida até", "Aberturas"],
    rows.map((r) => [r.number, r.title, r.client_name, r.seller_name, r.status, reais(r.amount_cents), r.sent_version ?? "", r.created_at, r.sent_at ?? "", r.first_viewed_at ?? "", r.closed_at ?? "", r.valid_until ?? "", r.views]),
  );
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="propostas.csv"', "cache-control": "no-store" } });
});

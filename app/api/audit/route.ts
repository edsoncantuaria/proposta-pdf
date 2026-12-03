import { listAudit, verifyAuditChain } from "@/lib/server/audit";
import { toCsv } from "@/lib/server/csv";
import { query, route } from "@/lib/server/http";

export const runtime = "nodejs";

export const GET = route({ role: "owner" }, ({ req }) => {
  const q = query(req);
  if (q.format === "csv") {
    const { items } = listAudit({ ...q, page: 1, pageSize: 100 });
    return new Response(toCsv(["Data", "Quem", "Tipo", "Ação", "Entidade", "Id", "Detalhe"], items.map((r) => [r.at, r.actor_label, r.actor_type, r.action, r.entity, r.entity_id ?? "", r.detail])), {
      headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="auditoria.csv"', "cache-control": "no-store" },
    });
  }
  return { ...listAudit(q), chain: verifyAuditChain() };
});

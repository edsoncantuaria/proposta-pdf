import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import type { ChargeStatus } from "@/lib/boleto-provider";
import { markChargeStatus, updateChargeManual } from "@/lib/service/charges";

export const PATCH = route(async (req, { session, params }) => {
  const b = await body<{ digitableLine?: string; dueDate?: string; status?: ChargeStatus; paidAt?: string }>(req);
  const db = getDb();
  if (b.status && ["aberto", "pago", "vencido", "cancelado"].includes(b.status)) {
    const charge = markChargeStatus(db, session!.workspaceId, params.id, { status: b.status, paidAt: b.paidAt });
    return json({ charge });
  }
  const res = updateChargeManual(db, session!.workspaceId, params.id, {
    digitableLine: typeof b.digitableLine === "string" ? b.digitableLine : undefined,
    dueDate: typeof b.dueDate === "string" ? b.dueDate : undefined,
  });
  return json(res);
}, { auth: true });

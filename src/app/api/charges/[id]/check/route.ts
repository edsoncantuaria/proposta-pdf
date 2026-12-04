import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { limits } from "@/lib/ratelimit";
import { checkProviderBoleto } from "@/lib/service/charges";

export const POST = route(async (_req, { session, params }) => {
  const charge = await checkProviderBoleto(getDb(), session!.workspaceId, params.id);
  return json({ charge });
}, { auth: true, limit: { key: "charge_check", max: limits.login, windowMs: 60_000 } });

import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { extendValidity } from "@/lib/service/proposals";

export const POST = route(async (req, { session, params }) => {
  const b = await body<{ days?: number }>(req).catch(() => ({} as { days?: number }));
  const days = typeof b.days === "number" && b.days >= 1 && b.days <= 365 ? Math.floor(b.days) : undefined;
  return json(extendValidity(getDb(), session!.workspaceId, params.id, days));
}, { auth: true });

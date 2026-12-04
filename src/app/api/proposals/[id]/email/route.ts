import { getDb } from "@/lib/db";
import { body, json, route, serverBase } from "@/lib/http";
import { limits } from "@/lib/ratelimit";
import { sendProposalByEmail } from "@/lib/service/notifications";

export const POST = route(async (req, { session, params }) => {
  const b = await body<{ kind?: string; message?: string }>(req).catch(() => ({ kind: undefined, message: undefined }));
  const kind = b.kind === "reminder" ? "reminder" : "proposal";
  const message = typeof b.message === "string" ? b.message : undefined;
  const res = await sendProposalByEmail(getDb(), session!.workspaceId, params.id, { base: await serverBase(), kind, message });
  return json(res);
}, { auth: true, limit: { key: "email", max: limits.login, windowMs: 60_000 } });

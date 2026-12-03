import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { clearLogo, setLogo } from "@/lib/service/library";

export const PUT = route(async (req, { session }) => {
  const b = (await body(req)) as { dataUrl?: unknown };
  setLogo(getDb(), session!.workspaceId, b?.dataUrl);
  return json({ ok: true });
}, { auth: true });

export const DELETE = route((_r, { session }) => {
  clearLogo(getDb(), session!.workspaceId);
  return json({ ok: true });
}, { auth: true });

import { getDb } from "@/lib/db";
import { body, endSession, json, route } from "@/lib/http";
import { deleteAccount } from "@/lib/service/data";

export const POST = route(async (req, { session }) => {
  const b = await body<{ email?: string }>(req);
  deleteAccount(getDb(), session!.userId, String(b.email ?? ""));
  await endSession();
  return json({ ok: true });
}, { auth: true });

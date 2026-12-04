import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { markNotificationsRead, unreadNotificationsCount } from "@/lib/service/notifications";

export const POST = route(async (req, { session }) => {
  const b = await body<{ id?: string }>(req).catch(() => ({ id: undefined }));
  const db = getDb();
  const marked = markNotificationsRead(db, session!.workspaceId, typeof b.id === "string" ? b.id : undefined);
  return json({ marked, unread: unreadNotificationsCount(db, session!.workspaceId) });
}, { auth: true });

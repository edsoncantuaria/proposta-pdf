import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { listNotifications, unreadNotificationsCount } from "@/lib/service/notifications";

export const GET = route(async (_req, { session }) => {
  const db = getDb();
  const items = listNotifications(db, session!.workspaceId, 25);
  const unread = unreadNotificationsCount(db, session!.workspaceId);
  return json({ items, unread });
}, { auth: true });

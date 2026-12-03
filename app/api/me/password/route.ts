import { changePassword } from "@/lib/server/auth";
import { readJson, route } from "@/lib/server/http";

export const runtime = "nodejs";

export const POST = route({}, async ({ req, user }) => {
  const b = await readJson(req);
  await changePassword(user, b.current, b.next);
});

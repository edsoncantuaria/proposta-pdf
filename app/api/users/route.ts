import { createUser, listUsers } from "@/lib/server/auth";
import { json, readJson, route } from "@/lib/server/http";

export const runtime = "nodejs";

export const GET = route({ role: "owner" }, ({ user }) => ({ items: listUsers(user) }));
export const POST = route({ role: "owner" }, async ({ req, user }) => json(await createUser(user, await readJson(req)), 201));

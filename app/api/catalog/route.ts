import { createItem, listCatalog } from "@/lib/server/catalog";
import { json, query, readJson, route } from "@/lib/server/http";

export const runtime = "nodejs";

export const GET = route({}, ({ req, user }) => {
  const q = query(req);
  return listCatalog({ q: q.q, all: user.role === "owner" && q.all === "1", page: q.page, pageSize: q.pageSize });
});
export const POST = route({}, async ({ req, user }) => json(createItem(user, await readJson(req)), 201));

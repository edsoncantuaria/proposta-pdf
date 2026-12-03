import { createClient, listClients } from "@/lib/server/clients";
import { json, query, readJson, route } from "@/lib/server/http";

export const runtime = "nodejs";

export const GET = route({}, ({ req, user }) => {
  const q = query(req);
  return listClients(user, { q: q.q, archived: q.archived === "1", page: q.page, pageSize: q.pageSize });
});
export const POST = route({}, async ({ req, user }) => json(createClient(user, await readJson(req)), 201));

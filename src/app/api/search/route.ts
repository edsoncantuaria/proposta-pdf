import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";

export const GET = route(async (req, { session }) => {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (!q) return json({ proposals: [], clients: [], catalog: [] });
  const db = getDb();
  const ws = session!.workspaceId;
  const like = `%${q.replace(/[%_]/g, "\\$&")}%`;

  const proposals = db
    .prepare(
      `SELECT p.id, p.number, json_extract(v.data, '$.title') AS title, v.status, COALESCE(c.name, '') AS client
       FROM proposals p
       JOIN versions v ON v.proposal_id=p.id AND v.version=(SELECT max(version) FROM versions WHERE proposal_id=p.id)
       LEFT JOIN clients c ON c.id=p.client_id
       WHERE p.workspace_id=? AND (json_extract(v.data, '$.title') LIKE ? ESCAPE '\\' OR COALESCE(c.name, '') LIKE ? ESCAPE '\\' OR CAST(p.number AS TEXT) = ?)
       ORDER BY v.updated_at DESC LIMIT 6`,
    )
    .all(ws, like, like, q.replace(/^#/, "")) as { id: string; number: number; title: string; status: string; client: string }[];

  const clients = db
    .prepare(
      `SELECT id, name, company, email FROM clients
       WHERE workspace_id=? AND (name LIKE ? ESCAPE '\\' OR company LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\')
       ORDER BY name LIMIT 5`,
    )
    .all(ws, like, like, like) as { id: string; name: string; company: string; email: string }[];

  const catalog = db
    .prepare(
      `SELECT id, name, price_cents FROM catalog_items
       WHERE workspace_id=? AND (name LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')
       ORDER BY name LIMIT 5`,
    )
    .all(ws, like, like) as { id: string; name: string; price_cents: number }[];

  return json({ proposals, clients, catalog });
}, { auth: true });

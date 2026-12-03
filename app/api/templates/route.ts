import { listTemplates, saveTemplate } from "@/lib/server/catalog";
import { json, readJson, route } from "@/lib/server/http";
import { getRow, loadVersion } from "@/lib/server/proposals";

export const runtime = "nodejs";

export const GET = route({}, () => ({ items: listTemplates().map((t) => ({ ...t, content: JSON.parse(t.content) })) }));
/** Cria modelo com `content` ou a partir de uma proposta existente (`fromProposalId`). */
export const POST = route({}, async ({ req, user }) => {
  const b = await readJson(req);
  if (b.fromProposalId) {
    const row = getRow(user, Number(b.fromProposalId));
    return json(saveTemplate(user, { name: b.name, description: b.description, content: loadVersion(row.id, row.current_version) }), 201);
  }
  return json(saveTemplate(user, b), 201);
});

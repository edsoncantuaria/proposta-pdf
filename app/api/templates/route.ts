import { listTemplates, saveTemplate } from "@/lib/server/catalog";
import { json, readJson, route } from "@/lib/server/http";

export const runtime = "nodejs";

export const GET = route({}, () => ({ items: listTemplates().map((t) => ({ ...t, content: JSON.parse(t.content) })) }));
export const POST = route({}, async ({ req, user }) => json(saveTemplate(user, await readJson(req)), 201));

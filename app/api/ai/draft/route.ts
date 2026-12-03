import { aiAvailable, draftText } from "@/lib/server/ai";
import { readJson, route } from "@/lib/server/http";

export const runtime = "nodejs";

export const GET = route({}, () => ({ available: aiAvailable() }));
export const POST = route({}, async ({ req, user }) => {
  const b = await readJson(req);
  return draftText(user, { kind: b.kind === "terms" ? "terms" : "intro", brief: b.brief, title: b.title, client: b.client });
});

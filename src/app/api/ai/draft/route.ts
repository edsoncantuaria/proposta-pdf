import { getDb } from "@/lib/db";
import { body, json, route } from "@/lib/http";
import { AppError } from "@/lib/service/errors";
import { aiEnabled, generateDraft } from "@/lib/service/ai";
import { createProposal } from "@/lib/service/proposals";
import { hit } from "@/lib/ratelimit";

export const maxDuration = 90;

export const POST = route(async (req, { session }) => {
  if (!aiEnabled()) throw new AppError(503, "ai_off", "IA não configurada.");
  if (!hit(`ai:${session!.userId}`, Number(process.env.BRIO_LIMIT_AI ?? 6), 60_000)) throw new AppError(429, "too_many_ai", "Muitos pedidos.");
  const b = (await body(req)) as { prompt?: unknown; clientId?: unknown };
  const data = await generateDraft(typeof b.prompt === "string" ? b.prompt : "", session!.locale);
  const p = createProposal(getDb(), session!.workspaceId, { clientId: typeof b.clientId === "string" && b.clientId ? b.clientId : null, data, locale: session!.locale });
  return json({ id: p.id }, 201);
}, { auth: true });

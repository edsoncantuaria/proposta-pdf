import { z } from "zod";
import { getDb } from "@/lib/db";
import { body as readBody, json, route } from "@/lib/http";
import { createTemplate, listTemplates } from "@/lib/service/library";
import { starterTemplateData } from "@/lib/service/starter";
import { emptyData, localeSchema } from "@/lib/types";
import { badRequest } from "@/lib/service/errors";

const schema = z.object({ name: z.string().trim().min(1).max(120), from: z.enum(["blank", "starter"]).default("blank") });

export const GET = route((_r, { session }) => json(listTemplates(getDb(), session!.workspaceId)), { auth: true });

export const POST = route(async (req, { session }) => {
  const p = schema.safeParse(await readBody(req).catch(() => null));
  if (!p.success) throw badRequest("template_invalid");
  const locale = localeSchema.parse(session!.locale);
  const data = p.data.from === "starter" ? starterTemplateData(locale) : { ...emptyData(locale), title: p.data.name };
  return json(createTemplate(getDb(), session!.workspaceId, p.data.name, data), 201);
}, { auth: true });

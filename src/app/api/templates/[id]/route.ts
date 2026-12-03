import { z } from "zod";
import { getDb } from "@/lib/db";
import { body as readBody, json, route } from "@/lib/http";
import { deleteTemplate, updateTemplate } from "@/lib/service/library";
import { proposalDataSchema } from "@/lib/types";
import { badRequest } from "@/lib/service/errors";

const schema = z.object({ name: z.string().trim().min(1).max(120), data: proposalDataSchema });

export const PUT = route(async (req, { session, params }) => {
  const p = schema.safeParse(await readBody(req).catch(() => null));
  if (!p.success) throw badRequest("template_invalid");
  return json(updateTemplate(getDb(), session!.workspaceId, params.id, p.data.name, p.data.data));
}, { auth: true });

export const DELETE = route((_r, { session, params }) => {
  deleteTemplate(getDb(), session!.workspaceId, params.id);
  return json({ ok: true });
}, { auth: true });

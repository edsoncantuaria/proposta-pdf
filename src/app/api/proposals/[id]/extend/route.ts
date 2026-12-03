import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import { body, clientIp, json, route } from "@/lib/http";
import { extendValidity } from "@/lib/service/proposals";

// Prorrogar cria uma nova versão e a envia: o emissor a assina de novo, com a senha.
export const POST = route(async (req, { session, params }) => {
  const b = await body<{ days?: number; password?: string }>(req);
  const days = typeof b.days === "number" && b.days >= 1 && b.days <= 365 ? Math.floor(b.days) : undefined;
  const ua = (await headers()).get("user-agent") ?? "";
  return json(extendValidity(getDb(), session!.workspaceId, params.id, days, { userId: session!.userId, password: String(b.password ?? ""), ip: await clientIp(), userAgent: ua }));
}, { auth: true });

import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import { body, clientIp, json, route } from "@/lib/http";
import { limits } from "@/lib/ratelimit";
import { sendVersion } from "@/lib/service/proposals";

// Enviar = assinar como emissor: exige a senha da conta.
export const POST = route(async (req, { session, params }) => {
  const b = await body<{ password?: string; otp?: string }>(req);
  const ua = (await headers()).get("user-agent") ?? "";
  return json(sendVersion(getDb(), session!.workspaceId, params.id, { userId: session!.userId, password: String(b.password ?? ""), otp: typeof b.otp === "string" ? b.otp : undefined, ip: await clientIp(), userAgent: ua }));
}, { auth: true, limit: { key: "send", max: limits.login, windowMs: 60_000 } });

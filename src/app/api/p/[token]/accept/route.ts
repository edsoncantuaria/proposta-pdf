import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import { body, clientIp, json, route } from "@/lib/http";
import { limits } from "@/lib/ratelimit";
import { acceptPublic } from "@/lib/service/proposals";

// Assinar como cliente: código enviado por e-mail + consentimento.
export const POST = route(async (req, { params }) => {
  const b = await body<{ challengeId?: string; code?: string; consent?: boolean }>(req);
  const ua = (await headers()).get("user-agent") ?? "";
  return json(acceptPublic(getDb(), params.token, { challengeId: String(b.challengeId ?? ""), code: String(b.code ?? ""), consent: b.consent === true, ip: await clientIp(), userAgent: ua }));
}, { limit: { key: "public", max: limits.publicLink, windowMs: 60_000 } });

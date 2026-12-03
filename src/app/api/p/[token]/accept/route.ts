import { getDb } from "@/lib/db";
import { body, clientIp, json, route } from "@/lib/http";
import { limits } from "@/lib/ratelimit";
import { acceptPublic } from "@/lib/service/proposals";

export const POST = route(async (req, { params }) => {
  const b = await body<{ name?: string }>(req);
  return json(acceptPublic(getDb(), params.token, { name: String(b.name ?? ""), ip: await clientIp() }));
}, { limit: { key: "public", max: limits.publicLink, windowMs: 60_000 } });

import { clientIp, rateLimit } from "@/lib/server/core";
import { isLocale } from "@/lib/i18n";
import { validateProposal } from "@/lib/proposal";
import { renderProposal } from "@/lib/render-proposal";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 100_000;

const json = (body: unknown, status: number) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** POST { locale, proposal } → application/pdf. O servidor não guarda nada. */
export async function POST(request: Request) {
  if (!rateLimit(`pdf-generator:${clientIp(request)}`, 20, 60_000)) return json({ error: "rate_limited" }, 429);
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json({ error: "payload_too_large" }, 413);

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return json({ error: "payload_too_large" }, 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const { locale, proposal } = (body ?? {}) as { locale?: string; proposal?: unknown };
  if (typeof locale !== "string" || !isLocale(locale)) return json({ error: "invalid_locale" }, 400);

  const result = validateProposal(proposal);
  if (!result.ok) return json({ error: "invalid_proposal", errors: result.errors }, 400);

  try {
    const { pdf, fileName } = await renderProposal(result.data, locale);
    return new Response(new Uint8Array(pdf), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${fileName}"`,
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    console.error("pdf render failed", error);
    return json({ error: "render_failed" }, 500);
  }
}

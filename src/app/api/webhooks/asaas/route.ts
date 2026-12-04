import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { processAsaasWebhook } from "@/lib/service/charges";

function safeTokenMatch(expected: string, received: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Recebe eventos de boleto do Asaas (PAYMENT_RECEIVED, PAYMENT_CONFIRMED, PAYMENT_OVERDUE, etc.).
 * Valida `asaas-access-token` contra BRIO_ASAAS_WEBHOOK_TOKEN com comparação em tempo constante.
 * Idempotente por event.id (replay seguro).
 */
export async function POST(req: Request) {
  const expected = process.env.BRIO_ASAAS_WEBHOOK_TOKEN?.trim() ?? "";
  if (!expected) {
    return NextResponse.json({ error: "webhook_not_configured" }, { status: 503 });
  }
  const received = req.headers.get("asaas-access-token")?.trim() ?? "";
  if (!received || !safeTokenMatch(expected, received)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const res = processAsaasWebhook(getDb(), payload as Parameters<typeof processAsaasWebhook>[1]);
  return NextResponse.json({ ok: true, ...res }, { status: 200 });
}

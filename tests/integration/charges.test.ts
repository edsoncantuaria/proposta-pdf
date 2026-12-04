import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setClock } from "@/lib/clock";
import { buildValidDigitableLine } from "@/lib/boleto";
import { FakeBoletoProvider, setBoletoProviderForTest } from "@/lib/boleto-provider";
import { AppError } from "@/lib/service/errors";
import * as C from "@/lib/service/charges";
import { listNotifications } from "@/lib/service/notifications";
import { mkAccount, mkDb, mkProposal, sampleData, sendAs, signAs } from "./helpers";

const fake = new FakeBoletoProvider();

beforeEach(() => {
  fake.reset();
  setBoletoProviderForTest(fake);
  setClock(() => new Date("2026-12-03T12:00:00.000Z"));
});

afterEach(() => {
  setBoletoProviderForTest(null);
  setClock(null);
});

describe("cobrança por boleto ligada às parcelas", () => {
  it("gera cobranças ao aceitar proposta parcelada e permite modo manual com linha digitável, PDF e baixa", async () => {
    const db = mkDb();
    const { ws } = mkAccount(db);
    const p = mkProposal(db, ws, sampleData({ installments: 2, entry: { type: "none" } }));
    const sent = sendAs(db, ws, p.id);
    await signAs(db, sent.latest.token!);

    const charges = C.listChargesForProposal(db, ws, p.id);
    expect(charges).toHaveLength(2);
    expect(charges[0].installmentNo).toBe(1);
    expect(charges[0].installmentTotal).toBe(2);
    expect(charges[0].amountCents + charges[1].amountCents).toBe(sent.latest.totalCents);
    expect(charges[0].status).toBe("aberto");

    // Modo manual: cola linha digitável válida (47 dígitos)
    const line = buildValidDigitableLine({ bankCode: "341", dueDate: "2026-12-15", amountCents: charges[0].amountCents });
    const updated = C.updateChargeManual(db, ws, charges[0].id, { digitableLine: line });
    expect(updated.amountMismatch).toBe(false);
    expect(updated.charge.bankName).toBe("Itaú");
    expect(updated.charge.dueDate).toBe("2026-12-15");

    // Rejeita linha inválida
    expect(() => C.updateChargeManual(db, ws, charges[0].id, { digitableLine: "1234" })).toThrow(AppError);

    // Anexa PDF válido e recupera via link público
    const pdfBytes = new Uint8Array(Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF"));
    const withPdf = C.attachChargePdf(db, ws, charges[0].id, { filename: "boleto-1.pdf", bytes: pdfBytes });
    expect(withPdf.hasPdf).toBe(true);
    const pubPdf = C.getPublicChargePdf(db, sent.latest.token!, charges[0].id);
    expect(pubPdf.filename).toBe("boleto-1.pdf");

    // Marca como pago com data
    const paid = C.markChargeStatus(db, ws, charges[0].id, { status: "pago", paidAt: "2026-12-03" });
    expect(paid.status).toBe("pago");
    expect(paid.paidAt).toBe("2026-12-03");

    const sum = C.chargeSummary(db, ws, "BRL");
    expect(sum.paidCount).toBe(1);
    expect(sum.openCount).toBe(1);
    expect(sum.paidCents).toBe(charges[0].amountCents);
  });

  it("emite boleto no provedor, confere status ('Conferir agora') e processa webhook Asaas idempotente", async () => {
    const db = mkDb();
    const { ws } = mkAccount(db);
    const p = mkProposal(db, ws, sampleData({ installments: 2 }));
    const sent = sendAs(db, ws, p.id);
    await signAs(db, sent.latest.token!);

    const [c1, c2] = C.listChargesForProposal(db, ws, p.id);

    // Emissão via BoletoProvider (fake)
    const issued1 = await C.issueProviderBoleto(db, ws, c1.id);
    expect(issued1.mode).toBe("provider");
    expect(issued1.provider).toBe("fake");
    expect(issued1.providerId).toBeTruthy();
    expect(issued1.digitableLine).toHaveLength(47);

    // Conferir agora após pagamento no provedor
    fake.setStatus(issued1.providerId!, "pago", "2026-12-03");
    const checked = await C.checkProviderBoleto(db, ws, c1.id);
    expect(checked.status).toBe("pago");
    expect(checked.paidAt).toBe("2026-12-03");

    // Emite 2ª parcela e recebe webhook Asaas (PAYMENT_OVERDUE -> PAYMENT_RECEIVED + replay duplicado)
    const issued2 = await C.issueProviderBoleto(db, ws, c2.id);
    const r1 = C.processAsaasWebhook(db, { id: "evt_1", event: "PAYMENT_OVERDUE", payment: { id: issued2.providerId! } });
    expect(r1.status).toBe("vencido");

    const r2 = C.processAsaasWebhook(db, { id: "evt_2", event: "PAYMENT_RECEIVED", payment: { id: issued2.providerId!, paymentDate: "2026-12-04" } });
    expect(r2.status).toBe("pago");

    // Replay do mesmo evento é ignorado (idempotente)
    const rDup = C.processAsaasWebhook(db, { id: "evt_2", event: "PAYMENT_RECEIVED", payment: { id: issued2.providerId! } });
    expect(rDup.duplicate).toBe(true);

    // Evento fora de ordem (OVERDUE depois de pago) não rebaixa o status pago
    const rLate = C.processAsaasWebhook(db, { id: "evt_3", event: "PAYMENT_OVERDUE", payment: { id: issued2.providerId! } });
    expect(rLate.status).toBe("pago");

    expect(listNotifications(db, ws).some((n) => n.type === "charge_paid")).toBe(true);
  });

  it("gera alertas de Hoje ('vence amanhã' e 'pago ontem')", async () => {
    const db = mkDb();
    const { ws } = mkAccount(db);
    const p = mkProposal(db, ws, sampleData({ installments: 2 }));
    const sent = sendAs(db, ws, p.id);
    await signAs(db, sent.latest.token!);

    const [c1, c2] = C.listChargesForProposal(db, ws, p.id);
    C.markChargeStatus(db, ws, c1.id, { status: "pago", paidAt: "2026-12-02" });
    C.updateChargeManual(db, ws, c2.id, { dueDate: "2026-12-04" });

    const alerts = C.chargeAlerts(db, ws);
    expect(alerts.some((a) => a.chargeId === c1.id && a.kind === "paid_recently" && a.days === 1)).toBe(true);
    expect(alerts.some((a) => a.chargeId === c2.id && a.kind === "due_tomorrow")).toBe(true);
  });
});

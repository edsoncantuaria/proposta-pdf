import { describe, expect, it } from "vitest";
import * as P from "@/lib/service/proposals";
import * as C from "@/lib/service/charges";
import { verifyByCode } from "@/lib/service/signatures";
import { listSignatures } from "@/lib/service/signatures";
import { outbox } from "@/lib/mail";
import { mkAccount, mkDb, mkProposal, sampleData, sendAs, CLIENT_CPF } from "./helpers";

describe("opcionais interativos, resposta a comentários e comparação de versões", () => {
  it("cliente escolhe item opcional ao aceitar: recalcula total, cobranças e mantém assinatura válida", async () => {
    const db = mkDb();
    const { ws } = mkAccount(db);
    const data = sampleData({
      installments: 2,
      items: [
        { name: "Site institucional", description: "", unit: "un", group: "", optional: false, qtyH: 100, priceCents: 400000 },
        { name: "Manutenção mensal", description: "Opcional", unit: "mês", group: "", optional: true, qtyH: 100, priceCents: 100000 },
      ],
    });
    const p = mkProposal(db, ws, data);
    const sent = sendAs(db, ws, p.id);
    expect(sent.latest.totalCents).toBe(400000);

    outbox.length = 0;
    const ch = await P.requestSignatureCode(db, sent.latest.token!, { name: "Marina Costa", document: CLIENT_CPF });
    const code = outbox.at(-1)!.text.match(/\b(\d{6})\b/)![1];
    P.acceptPublic(db, sent.latest.token!, {
      challengeId: ch.challengeId,
      code,
      consent: true,
      selectedOptionals: [1],
      ip: "127.0.0.1",
      userAgent: "vitest",
    });

    const after = P.getProposal(db, ws, p.id);
    expect(after.latest.status).toBe("aceita");
    expect(after.latest.selectedOptionals).toEqual([1]);
    expect(after.latest.totalCents).toBe(500000);

    // Cobranças criadas já refletem o total com opcional (2 x R$ 2.500,00)
    const charges = C.listChargesForProposal(db, ws, p.id);
    expect(charges).toHaveLength(2);
    expect(charges[0].amountCents + charges[1].amountCents).toBe(500000);

    // Integridade criptográfica da assinatura permanece intacta
    const sig = listSignatures(db, after.latest.id).find((s) => s.role === "client")!;
    const v = verifyByCode(db, sig.code);
    expect(v.found && v.hashMatches && v.complete).toBe(true);
  });

  it("emissor responde comentário e compara v1 com v2", () => {
    const db = mkDb();
    const { ws } = mkAccount(db);
    const p = mkProposal(db, ws, sampleData({
      items: [{ name: "Projeto base", description: "", unit: "un", group: "", optional: false, qtyH: 100, priceCents: 300000 }],
    }));
    const sent = sendAs(db, ws, p.id);
    P.commentPublic(db, sent.latest.token!, { author: "Marina", body: "Pode incluir SEO?" });
    P.replyComment(db, ws, p.id, { body: "Claro, vou abrir a v2 com SEO incluído." });

    const pub = P.openPublic(db, sent.latest.token!, { countView: false });
    expect(pub.kind === "ok" && pub.comments).toHaveLength(2);

    P.newVersion(db, ws, p.id);
    P.updateDraft(db, ws, p.id, {
      data: sampleData({
        items: [
          { name: "Projeto base", description: "", unit: "un", group: "", optional: false, qtyH: 100, priceCents: 300000 },
          { name: "SEO técnico", description: "", unit: "un", group: "", optional: false, qtyH: 100, priceCents: 80000 },
        ],
      }),
    });

    const diff = P.latestVersionDiff(db, ws, p.id);
    expect(diff).not.toBeNull();
    expect(diff!.fromVersion).toBe(1);
    expect(diff!.toVersion).toBe(2);
    expect(diff!.diff.deltaCents).toBe(80000);
    expect(diff!.diff.addedItems).toEqual(["SEO técnico"]);
  });
});

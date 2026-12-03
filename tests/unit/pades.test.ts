import { describe, expect, it } from "vitest";
import { pdfTextCompact, readPdfSignatures } from "@/lib/pades";
import { signedPdf, unsignedPdf } from "../helpers/signedPdf";

const HASH = "a".repeat(8) + "0123456789abcdef".repeat(3) + "b".repeat(8);

describe("leitura de PDF assinado (PAdES)", () => {
  it("lê assinante, emissor, data e confere resumo e assinatura", () => {
    const s = readPdfSignatures(signedPdf(HASH, { name: "MARIA TESTE:12345678909" }));
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({ signer: "MARIA TESTE:12345678909", issuer: "MARIA TESTE:12345678909", subFilter: "ETSI.CAdES.detached", digestOk: true, signatureOk: true, coversWholeFile: true });
    expect(s[0].signedAt).toBe("2026-12-03T12:00:00.000Z");
  });
  it("detecta PDF alterado depois de assinado", () => {
    const s = readPdfSignatures(signedPdf(HASH, { tamperAfter: true }));
    expect(s[0].digestOk).toBe(false);
  });
  it("PDF sem assinatura não tem nenhuma", () => {
    expect(readPdfSignatures(unsignedPdf(HASH))).toEqual([]);
    expect(readPdfSignatures(Buffer.from("não é pdf"))).toEqual([]);
  });
  it("extrai o texto para achar o hash impresso", async () => {
    expect(await pdfTextCompact(signedPdf(HASH))).toContain(HASH);
  });
});

import { describe, expect, it } from "vitest";
import { buildValidDigitableLine, dueDateFromFactor, factorFromDueDate, mod10, parseDigitableLine } from "@/lib/boleto";

describe("boleto: validação e extração da linha digitável", () => {
  it("calcula fator de vencimento pré e pós reinício FEBRABAN (22/02/2025)", () => {
    expect(factorFromDueDate("2025-02-21")).toBe(9999);
    expect(factorFromDueDate("2025-02-22")).toBe(1000);
    expect(factorFromDueDate("2025-02-23")).toBe(1001);
    expect(dueDateFromFactor(1000, new Date("2026-12-03T12:00:00Z"))).toBe("2025-02-22");
    expect(dueDateFromFactor(1001, new Date("2026-12-03T12:00:00Z"))).toBe("2025-02-23");
    expect(dueDateFromFactor(9999, new Date("2025-02-10T12:00:00Z"))).toBe("2025-02-21");
  });

  it("valida linha digitável de 47 dígitos e extrai banco, valor e vencimento", () => {
    const line = buildValidDigitableLine({ bankCode: "341", dueDate: "2026-12-20", amountCents: 450000 });
    expect(line).toHaveLength(47);
    const parsed = parseDigitableLine(line, new Date("2026-12-03T12:00:00Z"));
    expect(parsed).not.toBeNull();
    expect(parsed!.kind).toBe("bancario");
    expect(parsed!.bankCode).toBe("341");
    expect(parsed!.bankName).toBe("Itaú");
    expect(parsed!.amountCents).toBe(450000);
    expect(parsed!.dueDate).toBe("2026-12-20");
    expect(parsed!.formatted).toContain(".");
  });

  it("rejeita linha digitável com dígito verificador adulterado ou tamanho inválido", () => {
    const line = buildValidDigitableLine({ bankCode: "077", dueDate: "2026-12-15", amountCents: 120000 });
    const badDv1 = line.slice(0, 9) + String((Number(line[9]) + 1) % 10) + line.slice(10);
    const badGeneralDv = line.slice(0, 32) + String(line[32] === "9" ? "8" : "9") + line.slice(33);
    expect(parseDigitableLine(badDv1)).toBeNull();
    expect(parseDigitableLine(badGeneralDv)).toBeNull();
    expect(parseDigitableLine("123456")).toBeNull();
  });

  it("valida linha digitável de arrecadação com 48 dígitos (módulo 10)", () => {
    // 8 (arrecadação), 2 (saneamento), 6 (valor real + mod 10), dvGeral, valor 15000 (11 dígitos), livre (29 dígitos)
    const bodyWithoutDv = "826" + "00000015000" + "12345678901234567890123456789";
    const dvGeral = mod10(bodyWithoutDv);
    const barcode = bodyWithoutDv.slice(0, 3) + String(dvGeral) + bodyWithoutDv.slice(3);
    expect(barcode).toHaveLength(44);
    const blocks = [0, 11, 22, 33].map((i) => {
      const b = barcode.slice(i, i + 11);
      return b + String(mod10(b));
    });
    const line48 = blocks.join("");
    expect(line48).toHaveLength(48);
    const parsed = parseDigitableLine(line48);
    expect(parsed).not.toBeNull();
    expect(parsed!.kind).toBe("arrecadacao");
    expect(parsed!.amountCents).toBe(15000);
  });
});

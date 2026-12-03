import { describe, expect, it } from "vitest";
import { formatTaxId, isCnpj, isCpf, isTaxId, maskEmail, maskTaxId } from "@/lib/br";

describe("CPF e CNPJ", () => {
  it("aceita documentos válidos, com ou sem máscara", () => {
    expect(isCpf("529.982.247-25")).toBe(true);
    expect(isCpf("52998224725")).toBe(true);
    expect(isCnpj("11.222.333/0001-81")).toBe(true);
    expect(isTaxId("11222333000181")).toBe(true);
  });
  it("rejeita dígito errado, tamanho errado e sequências repetidas", () => {
    expect(isCpf("529.982.247-24")).toBe(false);
    expect(isCpf("111.111.111-11")).toBe(false);
    expect(isCnpj("11.222.333/0001-80")).toBe(false);
    expect(isTaxId("1234")).toBe(false);
  });
  it("formata e mascara", () => {
    expect(formatTaxId("52998224725")).toBe("529.982.247-25");
    expect(maskTaxId("52998224725")).toBe("***.982.247-**");
    expect(maskEmail("maria@exemplo.com")).toBe("ma***@exemplo.com");
  });
});

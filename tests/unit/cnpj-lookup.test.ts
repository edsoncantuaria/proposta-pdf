import { beforeEach, describe, expect, it, vi } from "vitest";
import { lookupCnpj, resetCnpjCache } from "@/lib/cnpj-lookup";
import { AppError } from "@/lib/service/errors";

const CNPJ = "11.222.333/0001-81";
const ok = () =>
  new Response(JSON.stringify({ razao_social: "PADARIA DO CEDRO LTDA", nome_fantasia: "Padaria do Cedro", descricao_situacao_cadastral: "ATIVA", municipio: "NITEROI", uf: "RJ" }), { status: 200 });

describe("consulta de CNPJ", () => {
  beforeEach(() => resetCnpjCache());

  it("normaliza a resposta e usa cache de 24 h", async () => {
    const f = vi.fn(async () => ok());
    const a = await lookupCnpj(CNPJ, f, 1000);
    expect(a).toEqual({ cnpj: "11222333000181", razaoSocial: "PADARIA DO CEDRO LTDA", nomeFantasia: "Padaria do Cedro", situacao: "ATIVA", municipio: "NITEROI", uf: "RJ" });
    await lookupCnpj("11222333000181", f, 2000);
    expect(f).toHaveBeenCalledTimes(1);
    await lookupCnpj(CNPJ, f, 1000 + 24 * 3600 * 1000 + 1);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("rejeita CNPJ inválido sem chamar a API", async () => {
    const f = vi.fn();
    await expect(lookupCnpj("11.222.333/0001-82", f)).rejects.toMatchObject({ status: 422, code: "invalid_cnpj" });
    expect(f).not.toHaveBeenCalled();
  });

  it("404 vira null e fica em cache", async () => {
    const f = vi.fn(async () => new Response("{}", { status: 404 }));
    expect(await lookupCnpj(CNPJ, f)).toBeNull();
    expect(await lookupCnpj(CNPJ, f)).toBeNull();
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("falha do provedor e erro de rede viram 503 com código claro, sem cache", async () => {
    const down = vi.fn(async () => new Response("erro", { status: 500 }));
    await expect(lookupCnpj(CNPJ, down)).rejects.toBeInstanceOf(AppError);
    await expect(lookupCnpj(CNPJ, down)).rejects.toMatchObject({ status: 503, code: "cnpj_unavailable" });
    expect(down).toHaveBeenCalledTimes(2);
    const offline = vi.fn(async () => { throw new TypeError("fetch failed"); });
    await expect(lookupCnpj(CNPJ, offline)).rejects.toMatchObject({ status: 503, code: "cnpj_unavailable" });
  });
});

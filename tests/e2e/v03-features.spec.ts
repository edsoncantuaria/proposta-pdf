import { expect, test } from "@playwright/test";
import { buildValidDigitableLine } from "@/lib/boleto";
import { addClientInEditor, asClient, newProposalFromTemplate, sendAndGetLink, signAsClient, signup, waitSaved } from "./helpers";

test.skip(({ viewport }) => (viewport?.width ?? 0) < 1000, "jornadas rodam no desktop");

test("15. v0.3: cobrança por boleto manual, notificações, resposta a comentário e busca global", async ({ page, browser }) => {
  await signup(page);
  await newProposalFromTemplate(page);
  await addClientInEditor(page, "Clínica Vida", "clinica@vida.test");
  await waitSaved(page);

  const link = await sendAndGetLink(page);

  // Enviar por e-mail (driver de log em teste)
  await page.getByRole("button", { name: "Enviar por e-mail" }).click();
  await expect(page.getByText(/E-mail enviado para clinica@vida\.test/)).toBeVisible();

  // Cliente abre, comenta e assina
  const { page: cli, ctx } = await asClient(browser, link);
  await cli.locator("#ca").fill("Marina Silva");
  await cli.getByLabel("Seu comentário").fill("Podemos confirmar o vencimento do boleto?");
  await cli.getByRole("button", { name: "Enviar comentário" }).click();
  await expect(cli.getByText("Comentário enviado.")).toBeVisible();

  await signAsClient(cli, "Marina Silva");
  await expect(cli.getByText(/Aceita por Marina Silva/)).toBeVisible();

  // Proposta aceita: cliente e emissor baixam o contrato gerado dela (PDF de verdade)
  for (const who of [cli, page]) {
    if (who === page) await page.reload();
    const [dl] = await Promise.all([who.waitForEvent("download"), who.getByRole("button", { name: "Baixar contrato (PDF)" }).click()]);
    expect(dl.suggestedFilename()).toMatch(/^contrato-.*\.pdf$/);
    const path = await dl.path();
    expect((await import("node:fs")).readFileSync(path).subarray(0, 5).toString()).toBe("%PDF-");
  }

  // Emissor recarrega proposta: vê cobranças por boleto e aviso honesto do modo manual
  await page.reload();
  await expect(page.getByRole("heading", { name: "Cobranças por boleto" })).toBeVisible();
  await expect(page.getByText(/não existe consulta pública/i)).toBeVisible();

  // Cola linha digitável válida (47 dígitos) na primeira parcela
  const line = buildValidDigitableLine({ bankCode: "341", dueDate: "2026-12-20", amountCents: 300000 });
  await page.getByRole("button", { name: "Salvar boleto" }).first().click();
  await page.getByLabel("Linha digitável (47 ou 48 dígitos)").fill(line);
  await page.locator("form").getByRole("button", { name: "Salvar boleto" }).click();
  await expect(page.getByText("Itaú")).toBeVisible();

  // Marca parcela 1 como paga
  await page.getByRole("button", { name: "Marcar como pago" }).first().click();
  await page.locator("form").getByRole("button", { name: "Marcar como pago" }).click();
  await expect(page.getByText("Pago", { exact: true }).first()).toBeVisible();

  // Responde ao comentário do cliente
  await page.getByPlaceholder(/Responder ao cliente/).fill("Confirmado, boleto anexado!");
  await page.getByRole("button", { name: "Responder" }).click();
  await expect(page.getByText("Confirmado, boleto anexado!")).toBeVisible();

  // Cliente recarrega e vê a linha digitável + resposta do emissor
  await cli.reload();
  await expect(cli.getByText("Boletos das parcelas")).toBeVisible();
  await expect(cli.getByText("Itaú")).toBeVisible();
  await expect(cli.getByText("Confirmado, boleto anexado!")).toBeVisible();
  await ctx.close();

  // Busca global Ctrl+K encontra a proposta
  await page.keyboard.press("Control+k");
  const search = page.getByRole("dialog").locator("input");
  await expect(search).toBeVisible();
  await search.fill("Clínica");
  await expect(page.getByRole("dialog").getByText(/Clínica Vida/).first()).toBeVisible();
  await page.keyboard.press("Escape");
});

test("16. cliente PJ: busca de CNPJ preenche razão social e nome e mostra a situação", async ({ page }) => {
  await signup(page);
  await page.route("**/api/cnpj/*", (route) =>
    route.fulfill({ json: { cnpj: "11222333000181", razaoSocial: "PADARIA DO CEDRO LTDA", nomeFantasia: "Padaria do Cedro", situacao: "ATIVA", municipio: "NITEROI", uf: "RJ" } }),
  );
  await page.goto("/clientes");
  await page.getByRole("button", { name: "Novo cliente" }).click();

  const doc = page.getByLabel("CPF ou CNPJ");
  await doc.fill("11.222.333/0001-81");
  await page.getByRole("button", { name: "Buscar CNPJ" }).click();

  await expect(page.locator("#n-new")).toHaveValue("Padaria do Cedro");
  await expect(page.locator("#c-new")).toHaveValue("PADARIA DO CEDRO LTDA");
  await expect(page.locator("#ds-new")).toContainText("PADARIA DO CEDRO LTDA — ativa — NITEROI/RJ");
  await doc.fill("529.982.247-25");
  await expect(page.getByRole("button", { name: "Buscar CNPJ" })).toBeHidden();
});

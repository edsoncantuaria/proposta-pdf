import { expect, type Browser, type Page } from "@playwright/test";

let n = 0;
export const uniqueEmail = (tag = "u") => `${tag}-${Date.now().toString(36)}-${++n}@brio.test`;
export const PASSWORD = "senha-forte-e2e-1";

export async function signup(page: Page, email = uniqueEmail(), name = "Estúdio E2E") {
  await page.goto("/criar-conta");
  await page.getByLabel("Seu nome ou estúdio").fill(name);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await page.waitForURL("**/hoje");
  return email;
}

/** Cria proposta pelo modelo e devolve o id da URL. */
export async function newProposalFromTemplate(page: Page) {
  await page.goto("/propostas/nova");
  await page.getByRole("button", { name: "Criar proposta" }).click();
  await page.waitForURL(/\/propostas\/[0-9a-f-]{36}$/);
  return page.url().split("/").pop()!;
}

export async function addClientInEditor(page: Page, name: string, email: string) {
  await page.getByRole("button", { name: "Novo cliente" }).click();
  await page.locator("#nc-name").fill(name);
  await page.locator("#nc-email").fill(email);
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.locator("#client")).toHaveValue(/.+/);
}

export async function waitSaved(page: Page) {
  await expect(page.getByTestId("save-state")).toHaveText("Salvo", { timeout: 15000 });
}

export async function waitPreview(page: Page) {
  await page.waitForFunction(() => document.querySelectorAll("[data-testid=pdf-pages] canvas").length > 0, null, { timeout: 40000 });
}

export async function sendAndGetLink(page: Page): Promise<string> {
  await waitSaved(page);
  await page.getByRole("button", { name: "Enviar proposta" }).click();
  const link = page.getByTestId("public-link");
  await expect(link).toBeVisible();
  return (await link.textContent())!.trim();
}

export async function asClient(browser: Browser, url: string) {
  const ctx = await browser.newContext({ userAgent: "Mozilla/5.0 (X11; Linux x86_64) Chrome/130 Safari/537.36" });
  const page = await ctx.newPage();
  await page.goto(url);
  return { page, ctx };
}

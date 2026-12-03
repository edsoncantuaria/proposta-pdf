import { expect, type Page } from "@playwright/test";

export const OWNER = "marina@exemplo.com.br";
export const SELLER = "rafael@exemplo.com.br";
export const PASSWORD = "proposta-demo-2026";

/** Login pela API: o cookie httpOnly fica no contexto, como no navegador. */
export async function signIn(page: Page, email: string, password = PASSWORD) {
  const r = await page.request.post("/api/auth/login", { data: { email, password } });
  expect(r.ok(), `login de ${email}`).toBeTruthy();
}

/** Falha o teste se a página escrever erro no console ou lançar exceção. */
export function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  return () => expect(errors, "erros no console").toEqual([]);
}

export async function ready(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
}

export async function setTheme(page: Page, theme: "light" | "dark") {
  await page.addInitScript((t) => localStorage.setItem("pp-theme", t), theme);
}

export interface ProposalRef {
  id: number;
  title: string;
  status: string;
  public_token: string;
}

/** Propostas do demo pelo id (os ids do seed são estáveis). */
export async function proposalById(page: Page, id: number): Promise<ProposalRef> {
  const r = await page.request.get(`/api/proposals/${id}`);
  expect(r.ok()).toBeTruthy();
  return (await r.json()).proposal as ProposalRef;
}

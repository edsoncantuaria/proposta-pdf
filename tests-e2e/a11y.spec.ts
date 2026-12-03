import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { OWNER, SELLER, proposalById, ready, setTheme, signIn, watchConsole } from "./helpers";

/** Todas as telas das jornadas, nos dois temas. Falha com qualquer violação serious ou critical. */
const SCREENS: { name: string; path: string; as?: "owner" | "seller" | "public" | "none"; publicId?: number }[] = [
  { name: "login", path: "/login", as: "none" },
  { name: "esqueci", path: "/esqueci", as: "none" },
  { name: "painel", path: "/painel", as: "owner" },
  { name: "painel-vendedor", path: "/painel", as: "seller" },
  { name: "propostas", path: "/painel/propostas", as: "owner" },
  { name: "propostas-filtradas-vazio", path: "/painel/propostas?q=zzzz", as: "owner" },
  { name: "proposta-aceita", path: "/painel/propostas/1", as: "owner" },
  { name: "proposta-versoes-diff", path: "/painel/propostas/2?de=1&para=2", as: "owner" },
  { name: "proposta-recusada", path: "/painel/propostas/5", as: "owner" },
  { name: "editor", path: "/painel/propostas/2/editar", as: "owner" },
  { name: "nova", path: "/painel/propostas/nova", as: "owner" },
  { name: "clientes", path: "/painel/clientes", as: "owner" },
  { name: "catalogo", path: "/painel/catalogo", as: "owner" },
  { name: "modelos", path: "/painel/modelos", as: "owner" },
  { name: "equipe", path: "/painel/equipe", as: "owner" },
  { name: "auditoria", path: "/painel/auditoria", as: "owner" },
  { name: "emails", path: "/painel/emails", as: "owner" },
  { name: "configuracoes", path: "/painel/configuracoes", as: "owner" },
  { name: "publica-enviada", path: "", as: "public", publicId: 3 },
  { name: "publica-aceita", path: "", as: "public", publicId: 1 },
  { name: "publica-vencida", path: "", as: "public", publicId: 4 },
  { name: "gerador-pt", path: "/pt", as: "none" },
];

async function open(page: Page, s: (typeof SCREENS)[number]) {
  if (s.as === "owner") await signIn(page, OWNER);
  else if (s.as === "seller") await signIn(page, SELLER);
  if (s.as === "public") {
    await signIn(page, OWNER);
    const p = await proposalById(page, s.publicId!);
    await page.context().clearCookies();
    await page.goto(`/p/${p.public_token}`);
  } else await page.goto(s.path);
  await ready(page);
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`axe, tema ${theme}`, () => {
    for (const s of SCREENS) {
      test(s.name, async ({ page }) => {
        await setTheme(page, theme);
        const done = watchConsole(page);
        await open(page, s);
        const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
        const bad = res.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`), "violações sérias").toEqual([]);
        done();
      });
    }
  });
}

test.describe("teclado e movimento", () => {
  test("login: Tab percorre os controles na ordem e o foco é visível", async ({ page }) => {
    await page.goto("/login");
    await ready(page);
    const seen: string[] = [];
    for (let i = 0; i < 9; i++) {
      await page.keyboard.press("Tab");
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const cs = getComputedStyle(el);
        return { text: (el.getAttribute("aria-label") || el.textContent || el.getAttribute("name") || "").trim().slice(0, 40), outline: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 2 };
      });
      expect(info.outline, `foco visível em "${info.text}"`).toBe(true);
      seen.push(info.text);
    }
    expect(seen[0]).toBe("Pular para o conteúdo");
    expect(seen.join("|")).toMatch(/email.*password.*Entrar.*Esqueci a senha/);
  });

  test("painel: toda a navegação e as ações do cabeçalho são alcançáveis por teclado", async ({ page }) => {
    await signIn(page, OWNER);
    await page.goto("/painel");
    await ready(page);
    const reached = new Set<string>();
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Tab");
      reached.add(await page.evaluate(() => (document.activeElement?.textContent ?? "").trim()));
    }
    for (const label of ["Painel", "Propostas", "Clientes", "Catálogo", "Modelos", "Equipe", "Auditoria", "E-mails", "Configurações", "Tema escuro", "Sair"]) expect([...reached], label).toContain(label);
  });

  test("atalhos: n abre nova proposta, / foca a busca, g p vai às propostas", async ({ page }) => {
    await signIn(page, OWNER);
    await page.goto("/painel/propostas");
    await ready(page);
    await page.keyboard.press("/");
    await expect(page.getByLabel("Buscar")).toBeFocused();
    await page.keyboard.press("Escape");
    await page.locator("h1").click();
    await page.keyboard.press("n");
    await expect(page).toHaveURL(/\/painel\/propostas\/nova$/);
    await page.keyboard.press("g");
    await page.keyboard.press("p");
    await expect(page).toHaveURL(/\/painel\/propostas$/);
  });

  test("prefers-reduced-motion zera as durações dos tokens", async ({ page }) => {
    await page.goto("/login");
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--dur").trim())).toMatch(/^0(ms|s)$/);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--dur").trim())).toMatch(/^(200ms|0?\.2s)$/);
  });

  test("tema escuro persiste entre páginas e vem do sistema por padrão", async ({ page, browser }) => {
    await signIn(page, OWNER);
    await page.goto("/painel");
    await page.getByRole("button", { name: "Tema escuro" }).click();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
    await page.goto("/painel/clientes");
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
    const ctx = await browser.newContext({ baseURL: "http://127.0.0.1:3202", colorScheme: "dark" });
    const p = await ctx.newPage();
    await p.goto("/login");
    expect(await p.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
    await ctx.close();
  });
});

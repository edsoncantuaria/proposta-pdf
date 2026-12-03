import { expect, test, type Page } from "@playwright/test";
import { OWNER, proposalById, ready, setTheme, signIn } from "./helpers";

/**
 * Regressão visual das telas-chave em 1440 e 390 (claro) e das principais em escuro.
 * Dados vêm do demo semeado com relógio fixo; o que é aleatório (links, hashes) é mascarado.
 * Atualizar baseline: npm run e2e:update
 */
const SIZES = { "1440": { width: 1440, height: 900 }, "390": { width: 390, height: 844 } } as const;

const volatile = (page: Page) => [page.locator("input[readonly]"), page.locator(".hash"), page.locator("td.sub")];

interface Shot {
  name: string;
  path: string;
  publicId?: number;
  dark?: boolean;
}
const SHOTS: Shot[] = [
  { name: "login", path: "/login" },
  { name: "painel", path: "/painel", dark: true },
  { name: "propostas", path: "/painel/propostas", dark: true },
  { name: "proposta-aceita", path: "/painel/propostas/1" },
  { name: "proposta-versoes-diff", path: "/painel/propostas/2?de=1&para=2" },
  { name: "editor", path: "/painel/propostas/2/editar" },
  { name: "clientes", path: "/painel/clientes" },
  { name: "catalogo", path: "/painel/catalogo" },
  { name: "auditoria", path: "/painel/auditoria" },
  { name: "publica-enviada", path: "", publicId: 3, dark: true },
  { name: "publica-aceita", path: "", publicId: 1 },
  { name: "publica-vencida", path: "", publicId: 4 },
  { name: "propostas-vazio", path: "/painel/propostas?q=zzzz" },
];

for (const [label, viewport] of Object.entries(SIZES)) {
  test.describe(`${label}px`, () => {
    test.use({ viewport });
    for (const s of SHOTS) {
      for (const theme of s.dark ? (["light", "dark"] as const) : (["light"] as const)) {
        test(`${s.name} (${theme})`, async ({ page }) => {
          await setTheme(page, theme);
          await signIn(page, OWNER);
          if (s.publicId) {
            const p = await proposalById(page, s.publicId);
            await page.context().clearCookies();
            await page.goto(`/p/${p.public_token}`);
          } else await page.goto(s.path);
          await ready(page);
          // barras fixas atrapalham a captura de página inteira; o comportamento fixo é coberto nas jornadas
          await page.addStyleTag({ content: ".pub-bar, .sticky-actions, .shell-top { position: static !important; }" });
          await expect(page).toHaveScreenshot(`${s.name}-${theme}-${label}.png`, { fullPage: true, mask: volatile(page) });
        });
      }
    }
  });
}

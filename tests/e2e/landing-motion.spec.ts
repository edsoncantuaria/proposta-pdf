import { test, expect } from "@playwright/test";

test.describe("landing: trilha do hero e entrada por rolagem", () => {
  test("sem preferência de movimento a trilha anima e termina completa", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const items = page.locator(".track li");
    await expect(items).toHaveCount(4);
    expect(await items.first().evaluate((el) => getComputedStyle(el).animationName)).toContain("track-ink");
    // última barra termina depois de 3 x 0,55 s + 0,5 s + 0,5 s: espera o estado final em vez de dormir
    await expect
      .poll(() => items.last().evaluate((el) => getComputedStyle(el, "::after").transform), { timeout: 6000 })
      .toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
    const colors = await items.evaluateAll((els) => els.map((el) => getComputedStyle(el).color));
    expect(new Set(colors).size).toBe(1);
  });

  test("com movimento reduzido nada anima e o estado final já aparece", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const names = await page.locator(".track li").evaluateAll((els) => els.map((el) => getComputedStyle(el).animationName));
    expect(names.every((n) => n === "none")).toBe(true);
    const step = page.locator(".land .step").first();
    expect(await step.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });

  test("as seções abaixo da dobra chegam a opacidade 1 depois de rolar até elas", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const last = page.locator(".land .step").last();
    await last.scrollIntoViewIfNeeded();
    await expect.poll(() => last.evaluate((el) => getComputedStyle(el).opacity), { timeout: 4000 }).toBe("1");
  });

  test("a trilha é só rótulo: o texto está no DOM e a lista tem nome acessível", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("list", { name: /caminho de uma proposta/i })).toBeVisible();
    await expect(page.locator(".track li").nth(2)).toHaveText(/Aberta pelo cliente/);
  });
});

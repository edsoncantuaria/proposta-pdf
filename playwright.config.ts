import { defineConfig } from "@playwright/test";

/**
 * Dois servidores de produção (next start) com bancos descartáveis e relógio fixo:
 *  - 3202: acessibilidade (abrir links públicos registra visualizações);
 *  - 3204: regressão visual, banco só dela para as capturas não dependerem da ordem dos arquivos;
 *  - 3203: jornadas que alteram dados.
 * Rode `npm run build` antes (o script `npm run e2e` já faz).
 */
const FIXED_NOW = "2026-12-02T15:00:00.000Z";
const server = (port: number, dir: string) => ({
  command: `sh -c "rm -rf .e2e-data/${dir} && exec node_modules/.bin/next start -p ${port}"`,
  url: `http://127.0.0.1:${port}/health`,
  timeout: 90_000,
  reuseExistingServer: false,
  env: { NODE_ENV: "production", DATA_DIR: `.e2e-data/${dir}`, APP_URL: `http://127.0.0.1:${port}`, PP_FIXED_NOW: FIXED_NOW, SCHEDULER: "off", COOKIE_SECURE: "0" },
});

export default defineConfig({
  testDir: "tests-e2e",
  snapshotPathTemplate: "{testDir}/__screenshots__/{testFilePath}/{arg}{ext}",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  timeout: 60_000,
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled" } },
  use: { channel: "chrome", locale: "pt-BR", timezoneId: "America/Sao_Paulo", reducedMotion: "reduce", trace: "off" },
  webServer: [server(3202, "ro"), server(3203, "rw"), server(3204, "vis")],
  projects: [
    { name: "leitura", testMatch: /a11y\.spec\.ts/, use: { baseURL: "http://127.0.0.1:3202" } },
    { name: "visual", testMatch: /visual\.spec\.ts/, use: { baseURL: "http://127.0.0.1:3204" } },
    { name: "jornadas", testMatch: /journeys\.spec\.ts/, use: { baseURL: "http://127.0.0.1:3203" } },
  ],
});

/**
 * Lighthouse (mobile, build de produção) nas telas-chave. Sobe o servidor, semeia o demo, mede e grava
 * docs/lighthouse/resultado.json. Uso: npm run build && npm run lighthouse
 * Metas: Performance >= 95, Boas práticas = 100, Acessibilidade >= 95, LCP < 2,0 s, CLS < 0,05.
 */
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import * as chromeLauncher from "chrome-launcher";
import lighthouse from "lighthouse";

const PORT = 3206;
const base = `http://127.0.0.1:${PORT}`;
const data = ".e2e-data/lh";
rmSync(data, { recursive: true, force: true });
const server = spawn("node_modules/.bin/next", ["start", "-p", String(PORT)], {
  env: { ...process.env, NODE_ENV: "production", DATA_DIR: data, APP_URL: base, SCHEDULER: "off", COOKIE_SECURE: "0" },
  stdio: "ignore",
});
const stop = () => server.kill("SIGTERM");
process.on("exit", stop);

for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(`${base}/health`)).ok) break;
  } catch {}
  await new Promise((r) => setTimeout(r, 500));
}

const login = await fetch(`${base}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "marina@exemplo.com.br", password: "proposta-demo-2026" }) });
const cookie = (login.headers.get("set-cookie") ?? "").split(";")[0]!;
const prop = (await (await fetch(`${base}/api/proposals/3`, { headers: { cookie } })).json()).proposal as { public_token: string };

const pages = [
  { name: "login", url: `${base}/login`, auth: false },
  { name: "painel", url: `${base}/painel`, auth: true },
  { name: "propostas", url: `${base}/painel/propostas`, auth: true },
  { name: "proposta", url: `${base}/painel/propostas/2`, auth: true },
  { name: "editor", url: `${base}/painel/propostas/2/editar`, auth: true },
  { name: "publica", url: `${base}/p/${prop.public_token}`, auth: false },
];

const chrome = await chromeLauncher.launch({ chromePath: "/usr/bin/google-chrome", chromeFlags: ["--headless=new", "--no-sandbox"] });
const out: Record<string, unknown>[] = [];
for (const p of pages) {
  const r = await lighthouse(p.url, { port: chrome.port, output: "json", logLevel: "error", onlyCategories: ["performance", "accessibility", "best-practices", "seo"], extraHeaders: p.auth ? { Cookie: cookie } : undefined });
  const lhr = r!.lhr;
  const score = (k: string) => Math.round((lhr.categories[k]!.score ?? 0) * 100);
  const audit = (k: string) => lhr.audits[k]!.numericValue ?? 0;
  const row = {
    pagina: p.name,
    performance: score("performance"),
    acessibilidade: score("accessibility"),
    boasPraticas: score("best-practices"),
    lcpMs: Math.round(audit("largest-contentful-paint")),
    cls: Number(audit("cumulative-layout-shift").toFixed(3)),
    tbtMs: Math.round(audit("total-blocking-time")),
    jsKB: Math.round(((lhr.audits["resource-summary"]!.details as unknown as { items: { resourceType: string; transferSize: number }[] }).items.find((i) => i.resourceType === "script")?.transferSize ?? 0) / 1024),
  };
  out.push(row);
  console.log(JSON.stringify(row));
}
await chrome.kill();
stop();
mkdirSync("docs/lighthouse", { recursive: true });
writeFileSync("docs/lighthouse/resultado.json", JSON.stringify({ data: new Date().toISOString().slice(0, 10), modo: "mobile (emulação padrão do Lighthouse, throttling simulado), build de produção", paginas: out }, null, 2) + "\n");

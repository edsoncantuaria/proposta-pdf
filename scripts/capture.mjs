// Refaz as capturas da landing (public/landing/*.jpg) a partir do app rodando com o seed.
// Uso: BRIO_DB=./data/demo.db npm run dev -- -p 3100 ; npm run seed ; BASE_URL=http://localhost:3100 BRIO_DB=./data/demo.db node scripts/capture.mjs
import { chromium } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";

// As variantes WebP que a landing usa (<nome>-<largura>.webp) saem destes JPG, por exemplo:
//   cwebp -q 74 -resize 640 0 editor.jpg -o editor-640.webp   (larguras em src/app/page.tsx, WIDTHS)
const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const db = new DatabaseSync(process.env.BRIO_DB ?? "./data/demo.db");
mkdirSync("public/landing", { recursive: true });
const b = await chromium.launch({ channel: "chrome" });

async function session(viewport, dsf = 1) {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: dsf });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/entrar`);
  await page.fill("#email", "demo@brio.test");
  await page.fill("#password", "demo-brio-2026");
  await Promise.all([page.waitForURL("**/hoje"), page.click("button.btn-primary")]);
  return page;
}
const jpg = (page, name, opts = {}) => page.screenshot({ path: `public/landing/${name}.jpg`, type: "jpeg", quality: 82, ...opts });

const n = await session({ width: 1000, height: 640 });
await n.waitForTimeout(500);
await jpg(n, "hoje");
await n.goto(`${BASE}/propostas`, { waitUntil: "networkidle" });
await jpg(n, "propostas");

const d = await session({ width: 1280, height: 760 });
const draft = db.prepare("SELECT p.id FROM proposals p JOIN versions v ON v.proposal_id=p.id WHERE v.status='rascunho' AND v.total_cents > 600000 ORDER BY p.number DESC LIMIT 1").get();
await d.goto(`${BASE}/propostas/${draft.id}`, { waitUntil: "networkidle" });
await d.waitForFunction(() => document.querySelectorAll("[data-testid=pdf-pages] canvas").length > 0, null, { timeout: 30000 });
await d.evaluate(() => document.querySelector("[data-testid=pdf-pages]")?.scrollTo(0, 0));
// mostra a página 2 (itens e totais) na prévia
await d.evaluate(() => document.querySelectorAll("[data-testid=pdf-pages] canvas")[1]?.scrollIntoView({ block: "start" }));
await d.waitForTimeout(400);
await jpg(d, "editor", { clip: { x: 252, y: 0, width: 1028, height: 700 } });

const m = await session({ width: 390, height: 780 }, 2);
const tok = db.prepare("SELECT token FROM versions WHERE status='vista' AND token IS NOT NULL LIMIT 1").get().token;
const ua = "Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile Safari/537.36";
await m.context().setExtraHTTPHeaders({ "User-Agent": ua });
await m.goto(`${BASE}/p/${tok}`, { waitUntil: "networkidle" });
await jpg(m, "link");
await b.close();
console.log("capturas ok");

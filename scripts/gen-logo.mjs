// Gera o conjunto de logo (design/logo e cópias em public/) a partir do símbolo e da fonte.
// Texto vira contorno (fontkit), então os SVGs não dependem de fonte instalada.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, copyFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as fontkit from "fontkit";
import { chromium } from "@playwright/test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, "design/logo");
const pub = resolve(root, "public");
mkdirSync(out, { recursive: true });

const tokens = JSON.parse(readFileSync(resolve(root, "design/tokens.json"), "utf8"));
const YELLOW = tokens.color.light.primary;
const INK = tokens.color.light.foreground;
const PAPER = tokens.color.light.background;

const font = fontkit.openSync(resolve(root, "public/fonts/hanken-grotesk-latin-800-normal.woff"));

/** Contorno do texto em unidades de saída; devolve { d, width }. */
function textPath(text, size, tracking = -0.025) {
  const run = font.layout(text);
  const k = size / font.unitsPerEm;
  let x = 0;
  let d = "";
  run.glyphs.forEach((g, i) => {
    const p = g.path.toFunction ? null : null; // (compat)
    void p;
    const cmds = g.path.commands;
    const fx = (v) => +(x + v * k).toFixed(2);
    const fy = (v) => +(-v * k).toFixed(2);
    for (const c of cmds) {
      const a = c.args;
      if (c.command === "moveTo") d += `M${fx(a[0])} ${fy(a[1])}`;
      else if (c.command === "lineTo") d += `L${fx(a[0])} ${fy(a[1])}`;
      else if (c.command === "quadraticCurveTo") d += `Q${fx(a[0])} ${fy(a[1])} ${fx(a[2])} ${fy(a[3])}`;
      else if (c.command === "bezierCurveTo") d += `C${fx(a[0])} ${fy(a[1])} ${fx(a[2])} ${fy(a[3])} ${fx(a[4])} ${fy(a[5])}`;
      else if (c.command === "closePath") d += "Z";
    }
    x += run.positions[i].xAdvance * k + tracking * size;
  });
  return { d, width: x - tracking * size };
}

const bShape = (ink, line = true) =>
  `<path d="M25 13v33" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>` +
  `<circle cx="35.5" cy="36" r="10" fill="none" stroke="${ink}" stroke-width="7"/>` +
  (line ? `<path d="M15 52h34" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>` : "");

const svg = (w, h, inner, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${inner}</svg>\n`;

const mark = svg(64, 64, `<rect x="4" y="4" width="56" height="56" rx="16" fill="${YELLOW}"/>${bShape(INK)}`, "Brio");
const markMono = svg(64, 64, bShape("currentColor"), "Brio");
const markMonoOutline = svg(64, 64, `<rect x="4" y="4" width="56" height="56" rx="16" fill="none" stroke="currentColor" stroke-width="3"/>${bShape("currentColor")}`, "Brio");
// favicon: sem a linha (3,5 de espessura borra em 16 px, hipótese conferida em tests/e2e/logo)
const favicon = svg(64, 64, `<rect x="2" y="2" width="60" height="60" rx="16" fill="${YELLOW}"/><path d="M26 12v40" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><circle cx="36" cy="38" r="11.5" fill="none" stroke="${INK}" stroke-width="9"/>`, "Brio");

// versão com nome: símbolo 64 + wordmark
const SIZE = 40;
const wm = textPath("brio", SIZE);
const gap = 12;
const W = Math.ceil(64 + gap + wm.width + 4);
const wordmark = (fill) => `<g transform="translate(${64 + gap} 45)"><path d="${wm.d}" fill="${fill}"/></g>`;
const logo = svg(W, 64, `<rect x="4" y="4" width="56" height="56" rx="16" fill="${YELLOW}"/>${bShape(INK)}${wordmark(INK)}`, "Brio");
const logoDark = svg(W, 64, `<rect x="4" y="4" width="56" height="56" rx="16" fill="${YELLOW}"/>${bShape(INK)}${wordmark(PAPER)}`, "Brio");
const logoMono = svg(W, 64, `${bShape("currentColor")}<rect x="4" y="4" width="56" height="56" rx="16" fill="none" stroke="currentColor" stroke-width="3"/>${wordmark("currentColor")}`, "Brio");

const files = { "mark.svg": mark, "mark-mono.svg": markMono, "mark-outline.svg": markMonoOutline, "favicon.svg": favicon, "logo.svg": logo, "logo-dark.svg": logoDark, "logo-mono.svg": logoMono };
for (const [n, c] of Object.entries(files)) writeFileSync(resolve(out, n), c);
copyFileSync(resolve(out, "favicon.svg"), resolve(pub, "icon.svg"));
copyFileSync(resolve(out, "mark.svg"), resolve(pub, "mark.svg"));
copyFileSync(resolve(out, "logo.svg"), resolve(pub, "logo.svg"));

// PNGs via navegador
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ deviceScaleFactor: 1 });
const tmp = mkdtempSync(resolve(tmpdir(), "brio-logo-"));
const shot = async (html, w, h, file) => {
  await page.setViewportSize({ width: w, height: h });
  // goto num arquivo (não setContent): file:// de fonte só carrega a partir de uma página file://
  const f = resolve(tmp, "p.html");
  writeFileSync(f, `<html><body style="margin:0;background:transparent">${html}</body></html>`);
  await page.goto(pathToFileURL(f).href);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
};
const inline = (s, w, h) => s.replace("<svg ", `<svg width="${w}" height="${h}" style="display:block" `);
await shot(inline(favicon, 32, 32), 32, 32, resolve(pub, "favicon-32.png"));
await shot(inline(favicon, 16, 16), 16, 16, resolve(out, "favicon-16.png"));
await shot(inline(mark, 192, 192), 192, 192, resolve(pub, "icon-192.png"));
await shot(inline(mark, 512, 512), 512, 512, resolve(pub, "icon-512.png"));
// apple-touch: sem transparência (iOS preenche de preto), quadrado cheio
const full = (px) => `<div style="width:${px}px;height:${px}px;background:${YELLOW};display:grid;place-items:center"><svg width="${Math.round(px * 0.62)}" height="${Math.round(px * 0.62)}" viewBox="14 8 40 48">${bShape(INK)}</svg></div>`;
await shot(full(180), 180, 180, resolve(pub, "apple-touch-icon.png"));
await shot(full(512), 512, 512, resolve(pub, "icon-maskable-512.png")); // zona segura: símbolo ocupa ~62%
for (const f of ["icon-192.png", "icon-512.png", "icon-maskable-512.png", "favicon-32.png", "apple-touch-icon.png"]) copyFileSync(resolve(pub, f), resolve(out, f));

// OG 1280x640
const fontUrl = pathToFileURL(resolve(pub, "fonts/hanken-grotesk-latin-800-normal.woff2")).href;
const font4 = pathToFileURL(resolve(pub, "fonts/hanken-grotesk-latin-400-normal.woff2")).href;
const og = `<style>@font-face{font-family:H;font-weight:800;src:url(${fontUrl})}@font-face{font-family:H;font-weight:400;src:url(${font4})}</style>
<div style="width:1280px;height:640px;background:${PAPER};font-family:H;color:${INK};display:flex;flex-direction:column;justify-content:space-between;padding:72px 80px;box-sizing:border-box">
  <div>${inline(logo, Math.round(W * 2), 128)}</div>
  <div><div style="font-weight:800;font-size:84px;letter-spacing:-0.035em;line-height:1.02;max-width:900px">Proposta bem feita, do envio ao aceite.</div>
  <div style="font-size:30px;color:#6B6450;margin-top:22px">Link para o cliente, versões, histórico e PDF em PT e EN.</div></div></div>`;
await shot(og, 1280, 640, resolve(pub, "og.png"));
copyFileSync(resolve(pub, "og.png"), resolve(out, "og.png"));
await browser.close();
rmSync(tmp, { recursive: true, force: true });
console.log("logo ok");

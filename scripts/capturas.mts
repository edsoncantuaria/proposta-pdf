/**
 * Gera prints e GIF do app real com a proposta de exemplo (dados fictícios).
 * Uso: npm run build && npm start (outra aba) e depois BASE_URL=http://127.0.0.1:3000 npm run capturas
 * Requer Google Chrome (CHROME_PATH) e ffmpeg. Presets do kit de capturas: desktop 1440x900, mobile 390x844.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const base = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const out = new URL("../docs/", import.meta.url).pathname;
mkdirSync(`${out}screenshots`, { recursive: true });
mkdirSync(`${out}assets`, { recursive: true });
const tmp = `${out}assets/.frames`;
mkdirSync(tmp, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome" });
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light", acceptDownloads: true });
const page = await desktop.newPage();
const ready = async () => {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
};
const text = async () => page.evaluate(() => document.body.innerText);
const assertClean = async () => {
  const t = await text();
  if (/lorem ipsum|undefined|\[object Object\]|NaN|TODO/.test(t)) throw new Error("placeholder visível na captura");
};

const frames: Array<{ file: string; seconds: number }> = [];
const shot = async (file: string, seconds: number) => {
  await page.screenshot({ path: file });
  frames.push({ file, seconds });
};

await page.goto(`${base}/pt`);
await ready();
await assertClean();
await page.screenshot({ path: `${out}screenshots/formulario.png` });
await shot(`${tmp}/1.png`, 2);

await page.getByRole("button", { name: "Ver o papel" }).click();
await page.waitForURL(/preview/);
await page.locator("article").first().waitFor();
await ready();
await assertClean();
await page.screenshot({ path: `${out}screenshots/preview.png` });
await shot(`${tmp}/2.png`, 3);

const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Baixar PDF" }).click()]);
await download.saveAs(`${tmp}/proposta.pdf`);
await shot(`${tmp}/3.png`, 1);
execFileSync("pdftoppm", ["-r", "110", "-f", "1", "-l", "1", "-png", "-singlefile", `${tmp}/proposta.pdf`, `${out}screenshots/pdf-capa`]);
execFileSync("pdftoppm", ["-r", "110", "-f", "2", "-l", "2", "-png", "-singlefile", `${tmp}/proposta.pdf`, `${out}screenshots/pdf-conteudo`]);
frames.push({ file: `${out}screenshots/pdf-capa.png`, seconds: 2.5 }, { file: `${out}screenshots/pdf-conteudo.png`, seconds: 3.5 });

const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const m = await mobile.newPage();
await m.goto(`${base}/pt`);
await m.waitForLoadState("networkidle");
await m.screenshot({ path: `${out}screenshots/mobile.png` });
await browser.close();

// GIF: quadros de largura igual (o PDF é redimensionado para a mesma largura do app).
const list = frames.map((f) => `file '${f.file}'\nduration ${f.seconds}`).join("\n") + `\nfile '${frames.at(-1)!.file}'\n`;
writeFileSync(`${tmp}/frames.txt`, list);
execFileSync("ffmpeg", [
  "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `${tmp}/frames.txt`,
  "-vf", "scale=760:428:force_original_aspect_ratio=decrease,pad=760:428:(ow-iw)/2:(oh-ih)/2:color=0x242220,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5",
  "-loop", "0", `${out}assets/preview.gif`,
]);
rmSync(tmp, { recursive: true, force: true });
console.log("ok: docs/screenshots/*.png e docs/assets/preview.gif");

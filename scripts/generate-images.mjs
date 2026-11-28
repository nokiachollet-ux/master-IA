// Génère l'image de partage (og-image.jpg) et les icônes PNG à partir du site construit.
// Usage : npm run build && node scripts/generate-images.mjs
// Nécessite Playwright avec Chromium (npx playwright install chromium) ; à relancer
// seulement si l'identité visuelle ou le titre d'accueil changent.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { createRequire } from "node:module";

// Playwright n'est pas une dépendance du projet : on utilise celui installé sur la machine.
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("Playwright est requis : npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}

const SITE = "_site";
const OUT = "src/assets/img";
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png" };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  try {
    const body = await readFile(join(SITE, path.endsWith("/") ? path + "index.html" : path));
    res.writeHead(200, { "content-type": types[extname(path)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();

// Image de partage 1200 × 630 : le hero de l'accueil, sans l'interface autour
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await page.goto(base + "/index.html", { waitUntil: "load" });
  await page.addStyleTag({ content: `
    .site-header, .badge, .hero__ctas, .chips, .hero__scroll, .skip-link { display: none !important; }
    .hero { min-height: 630px !important; height: 630px; justify-content: center !important; padding: 210px 0 0 !important; }
    .hero__title { font-size: 88px !important; }
    .hero__lead { font-size: 24px !important; max-width: 40ch; }
    .og-brand { position: absolute; left: 48px; top: 40px; z-index: 5; }
  ` });
  await page.evaluate(() => {
    const brand = document.querySelector(".site-footer .brand").cloneNode(true);
    brand.classList.add("og-brand");
    document.querySelector(".hero").appendChild(brand);
    document.querySelector(".hero__lead").textContent = "Formations IA et accompagnement des entreprises";
  });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/og-image.jpg`, type: "jpeg", quality: 86 });
  await page.close();
}

// Icônes PNG depuis le favicon SVG
const svg = await readFile(`${OUT}/favicon.svg`, "utf8");
for (const [file, size] of [["favicon-96.png", 96], ["apple-touch-icon.png", 180]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  // L'icône iOS est pleine (iOS applique lui-même ses coins arrondis)
  const icon = file.startsWith("apple") ? svg.replace('rx="15"', 'rx="0"') : svg;
  await page.setContent(`<html><body style="margin:0;background:transparent">${icon.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: `${OUT}/${file}`, omitBackground: true });
  await page.close();
}

await browser.close();
server.close();
console.log("Images générées dans", OUT);

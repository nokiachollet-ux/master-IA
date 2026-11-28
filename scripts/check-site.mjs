// Vérifications du site généré (_site) : liens internes, ancres, balises SEO essentielles.
// Usage : npm run check   (construit le site puis lance ce script)
import { readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, normalize } from "node:path";

const SITE = "_site";
const site = JSON.parse(await readFile("src/_data/site.json", "utf8"));
const basePath = new URL(site.url).pathname.replace(/\/?$/, "/");

const pages = (await readdir(SITE)).filter((f) => f.endsWith(".html"));
const html = Object.fromEntries(await Promise.all(pages.map(async (p) => [p, await readFile(join(SITE, p), "utf8")])));
const ids = Object.fromEntries(pages.map((p) => [p, new Set([...html[p].matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));

const errors = [];
const titles = new Map();

for (const page of pages) {
  const doc = html[page];
  const err = (msg) => errors.push(`${page} : ${msg}`);
  const noindex = /<meta name="robots" content="noindex">/.test(doc);

  if (!/<html lang="fr">/.test(doc)) err("attribut lang manquant");
  const title = (doc.match(/<title>([^<]*)<\/title>/) || [])[1];
  if (!title) err("<title> manquant");
  else if (titles.has(title)) err(`titre identique à ${titles.get(title)}`);
  else titles.set(title, page);
  if (!/<meta name="description" content="[^"]{50,}">/.test(doc)) err("meta description absente ou trop courte");
  if (!noindex && !/<link rel="canonical" href="https:\/\/[^"]+">/.test(doc)) err("canonical manquant");
  if (!/<meta property="og:image" content="https:\/\/[^"]+">/.test(doc)) err("og:image manquante");
  const h1 = (doc.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) err(`${h1} titre(s) <h1> au lieu d'un seul`);

  for (const [, attr, raw] of doc.matchAll(/\s(href|src)="([^"]*)"/g)) {
    if (/^(https?:|mailto:|tel:|data:)/.test(raw) || raw === "") continue;
    let [path, hash] = raw.split("#");
    path = path.split("?")[0];
    if (path.startsWith(basePath)) path = path.slice(basePath.length);
    else if (path.startsWith("/")) { err(`lien absolu hors du site : ${raw}`); continue; }
    const target = path === "" ? page : normalize(join(dirname(page), path));
    if (!existsSync(join(SITE, target))) { err(`${attr} cassé : ${raw}`); continue; }
    if (hash && target.endsWith(".html") && !ids[target]?.has(hash)) err(`ancre introuvable : ${raw}`);
  }
}

if (errors.length) {
  console.error(`✗ ${errors.length} problème(s) :\n` + errors.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}
console.log(`✓ ${pages.length} pages vérifiées : liens, ancres et balises essentielles OK`);

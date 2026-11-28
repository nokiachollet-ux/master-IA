// Configuration Eleventy — https://www.11ty.dev/docs/config/
// Les sources sont dans src/, le site généré dans _site/ (non versionné).

export default function (eleventyConfig) {
  // Fichiers copiés tels quels
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({
    "node_modules/gsap/dist/gsap.min.js": "assets/js/vendor/gsap.min.js",
    "node_modules/gsap/dist/ScrollTrigger.min.js": "assets/js/vendor/ScrollTrigger.min.js",
    "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2":
      "assets/fonts/inter-latin-wght-normal.woff2",
  });

  // Chemin de base du site (ex. "/Site-web-test1/" sur GitHub Pages)
  const basePath = (url) => {
    const p = new URL(url).pathname;
    return p.endsWith("/") ? p : p + "/";
  };
  eleventyConfig.addFilter("basePath", basePath);

  // Lien interne : relatif sur les pages normales, absolu sur la 404
  // (la 404 peut être servie à n'importe quelle profondeur d'URL).
  eleventyConfig.addFilter("u", function (path) {
    if (/^(https?:|mailto:|tel:|#)/.test(path)) return path; // externe ou ancre
    const ctx = this.ctx || {};
    if (ctx.absoluteLinks && ctx.site) return basePath(ctx.site.url) + path;
    return path;
  });

  // URL absolue (canonical, Open Graph, sitemap)
  eleventyConfig.addFilter("abs", (path, siteUrl) => {
    const base = siteUrl.endsWith("/") ? siteUrl : siteUrl + "/";
    return new URL(path.replace(/^\//, ""), base).href;
  });

  // Champ à compléter : affiche la valeur, ou un marqueur visible si elle est vide
  eleventyConfig.addFilter("todo", (value, label = "à compléter") => {
    if (value === undefined || value === null || String(value).trim() === "") {
      return `<mark class="todo">${label}</mark>`;
    }
    return value;
  });

  // Date du jour au format ISO (sitemap)
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));

  // Sérialisation JSON sûre pour les attributs et les scripts JSON-LD
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v).replace(/</g, "\\u003c"));

  eleventyConfig.addGlobalData("buildDate", () => new Date());

  // Typographie française : espace insécable avant « : » et « », espace fine
  // insécable avant ; ? !, et après « — uniquement dans le texte (ni balises,
  // ni attributs, ni scripts).
  eleventyConfig.addTransform("typo-fr", function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    let raw = false;
    return content
      .split(/(<[^>]+>)/)
      .map((part) => {
        if (part.startsWith("<")) {
          if (/^<(script|style)\b/i.test(part)) raw = true;
          else if (/^<\/(script|style)>/i.test(part)) raw = false;
          return part;
        }
        if (raw) return part;
        return part
          .replace(/ ([;?!])/g, " $1")
          .replace(/ ([:»])/g, " $1")
          .replace(/« /g, "« ");
      })
      .join("");
  });

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    templateFormats: ["njk"],
    htmlTemplateEngine: "njk",
  };
}

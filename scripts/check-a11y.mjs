// Fails if any page of the built site (dist/) breaks WCAG 2.2 A/AA as axe-core
// sees it, in the dark and in the light theme. dist/ is served locally under the
// same base path as on GitHub Pages, so links and assets resolve as in production.
import { createServer } from "node:http";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import config from "../astro.config.mjs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const DIST = path.join(process.cwd(), "dist");
const BASE = `${config.base.replace(/\/$/, "")}/`;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const THEMES = ["dark", "light"];
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8", ".xml": "application/xml",
};

const pages = [];
const walk = (dir) => {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    // Redirect stubs (astro.config redirects) only navigate away.
    else if (f.endsWith(".html") && !/<meta http-equiv="refresh"/i.test(readFileSync(p, "utf8"))) pages.push(path.relative(DIST, p).split(path.sep).join("/"));
  }
};
walk(DIST);
pages.sort();

const server = createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  let file = pathname.startsWith(BASE) ? path.join(DIST, decodeURIComponent(pathname.slice(BASE.length))) : null;
  if (file && !file.startsWith(DIST)) file = null;
  if (file && existsSync(file) && statSync(file).isDirectory()) file = path.join(file, "index.html");
  if (!file || !existsSync(file)) {
    res.writeHead(404, { "content-type": TYPES[".html"] });
    return res.end(readFileSync(path.join(DIST, "404.html")));
  }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const origin = `http://127.0.0.1:${server.address().port}`;

// CI uses Playwright's own Chromium; sandboxes may only have a preinstalled one.
const PREINSTALLED = "/opt/pw-browsers/chromium";
const executablePath = !existsSync(chromium.executablePath()) && existsSync(PREINSTALLED) ? PREINSTALLED : undefined;
const browser = await chromium.launch({ executablePath });

const problems = [];
try {
  for (const theme of THEMES) {
    // Reduced motion: entrance animations would otherwise be measured mid-fade.
    const context = await browser.newContext({ reducedMotion: "reduce" });
    await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
    const page = await context.newPage();
    for (const rel of pages) {
      const route = rel === "index.html" ? "" : rel.replace(/index\.html$/, "");
      await page.goto(`${origin}${BASE}${route}`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await page.addScriptTag({ content: axeSource });
      const violations = await page.evaluate((tags) => window.axe.run(document, { runOnly: { type: "tag", values: tags } }).then((r) => r.violations), TAGS);
      for (const v of violations) {
        for (const n of v.nodes) problems.push(`${BASE}${route} [${theme}] ${v.id}: ${n.target.join(" ")} — ${v.help}`);
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}

if (problems.length) {
  console.error(`Violaciones de accesibilidad (WCAG 2.2 AA, axe-core):\n  - ${problems.join("\n  - ")}`);
  process.exit(1);
}
console.log(`Accesibilidad OK: ${pages.length} páginas × ${THEMES.length} temas sin violaciones (${TAGS.join(", ")}).`);

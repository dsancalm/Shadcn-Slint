// Fails if any page of the built site (dist/) breaks WCAG 2.2 A/AA as axe-core
// sees it, in the dark and in the light theme. dist/ is served locally under the
// same base path as on GitHub Pages, so links and assets resolve as in production.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import { base } from "../src/lib/url.mjs";
import { serveDist } from "./serve-dist.mjs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const DIST = path.join(process.cwd(), "dist");
const BASE = `${base}/`;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const THEMES = ["dark", "light"];

const pages = readdirSync(DIST, { recursive: true })
  .map((f) => f.split(path.sep).join("/"))
  // Redirect stubs (astro.config redirects) only navigate away.
  .filter((f) => f.endsWith(".html") && !/<meta http-equiv="refresh"/i.test(readFileSync(path.join(DIST, f), "utf8")))
  .sort();

const { origin, close } = await serveDist();

// CHROMIUM_PATH: use an already installed Chromium instead of Playwright's own.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

const problems = [];
try {
  // Un tema por pestaña, a la vez: tarda la mitad.
  await Promise.all(THEMES.map(async (theme) => {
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
  }));
} finally {
  await browser.close();
  close();
}

if (problems.length) {
  console.error(`Violaciones de accesibilidad (WCAG 2.2 AA, axe-core):\n  - ${problems.join("\n  - ")}`);
  process.exit(1);
}
console.log(`Accesibilidad OK: ${pages.length} páginas × ${THEMES.length} temas sin violaciones (${TAGS.join(", ")}).`);

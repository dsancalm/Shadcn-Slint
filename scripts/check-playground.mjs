// Abre dist/playground/ en Chrome y comprueba que cada ejemplo compila y se pinta en el
// navegador con los ficheros publicados en dist/r/files. Falla si alguno no lo hace.
// Uso: node scripts/check-playground.mjs  (CHROMIUM_PATH=<ruta> para usar un Chromium ya instalado,
// como check-a11y; si no, el de Playwright: npx playwright install chromium)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const DIST = path.join(process.cwd(), "dist");
const BASE = "/Shadcn-Slint/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".slint": "text/plain", ".json": "application/json" };

const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (!pathname.startsWith(BASE)) return res.writeHead(404).end();
  let file = path.join(DIST, pathname.slice(BASE.length));
  if (!file.startsWith(DIST)) return res.writeHead(403).end();
  if (pathname.endsWith("/")) file = path.join(file, "index.html");
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const failures = [];
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => failures.push(`error de la página: ${e.message}`));
  const settled = () => page.waitForFunction(() => !/Cargando|Compilando/.test(document.getElementById("pg-status").textContent), null, { timeout: 120_000 });
  await page.goto(`${origin}${BASE}playground/`);
  await settled();
  const names = await page.$$eval("#pg-example option", (options) => options.map((o) => o.value));
  let ok = 0;
  for (const name of names) {
    await page.selectOption("#pg-example", name);
    await settled();
    const status = await page.textContent("#pg-status");
    const canvases = await page.$$eval("#pg-stage canvas", (c) => c.length);
    if (!status.startsWith("Listo") || canvases !== 1) {
      const diagnostics = await page.$$eval("#pg-diagnostics li", (l) => l.map((x) => x.textContent));
      failures.push(`${name}: ${status} ${diagnostics.join(" | ")}`);
    } else ok++;
  }
  console.log(`Playground: ${ok} de ${names.length} ejemplos compilan y se pintan en el navegador.`);
} finally {
  await browser.close();
  server.close();
}
if (failures.length) {
  console.error(failures.map((f) => `  - ${f}`).join("\n"));
  process.exit(1);
}

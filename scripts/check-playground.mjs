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

  // Elegir otro color base tiene que cambiar lo que se ve sin volver a compilar. Se mira el
  // fondo (Theme.background), que en modo oscuro es el tono 950 de la escala elegida.
  await page.selectOption("#pg-example", names[0]);
  await settled();
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  // Color (hex sin #) del píxel de la vista en (x, y) desde su esquina; por defecto, el fondo.
  const background = async (x = 2, y = 2) => {
    const box = await page.locator("#pg-stage canvas").boundingBox();
    const png = await page.screenshot({ clip: { x: box.x + x, y: box.y + y, width: 1, height: 1 } });
    return page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const ctx = new OffscreenCanvas(1, 1).getContext("2d");
      ctx.drawImage(img, 0, 0);
      return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, "0")).join("");
    }, `data:image/png;base64,${png.toString("base64")}`);
  };
  await page.waitForTimeout(300);
  const before = await background();
  await page.check('#pg-base input[value="slate"]');
  await page.waitForTimeout(300);
  const after = await background();
  // #020617 es el tono 950 de slate en registry/theme/palette.slint.
  if (after !== "020617") failures.push(`color base: con Slate el fondo es #${after} (antes #${before}), no #020617`);
  else console.log(`Playground: el color base cambia el fondo de #${before} a #${after}.`);

  // Elegir un color de tema tiene que teñir Theme.primary: un rectángulo de ese color pasa a
  // #193cb8, el tono 800 de blue en palette.slint (el que toca en modo oscuro).
  await page.fill("#pg-source", 'import { Theme } from "theme/tokens.slint";\nexport component Demo inherits Rectangle { background: Theme.primary; }\n//! fill\n');
  await page.press("#pg-source", "Control+Enter");
  await settled();
  await page.check('#pg-theme-color input[value="blue"]');
  await page.waitForTimeout(300);
  const primary = await background(20, 20);
  if (primary !== "193cb8") failures.push(`color de tema: con Blue, Theme.primary es #${primary}, no #193cb8`);
  else console.log("Playground: el color de tema tiñe el color principal.");
} finally {
  await browser.close();
  server.close();
}
if (failures.length) {
  console.error(failures.map((f) => `  - ${f}`).join("\n"));
  process.exit(1);
}

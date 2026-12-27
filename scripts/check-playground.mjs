// Abre dist/playground/ en Chrome y comprueba que cada ejemplo compila y se pinta en el
// navegador con los ficheros publicados en dist/r/files. Falla si alguno no lo hace.
// Uso: node scripts/check-playground.mjs  (CHROMIUM_PATH=<ruta> para usar un Chromium ya instalado,
// como check-a11y. Si no, se usa el de Playwright, que se instala con npx playwright install chromium)
import { chromium } from "playwright";
import { items } from "../src/lib/registry.mjs";
import { playgroundCode } from "../src/scripts/playground-core.js";
import { base } from "../src/lib/url.mjs";
import { serveDist } from "./serve-dist.mjs";

const { origin, close } = await serveDist();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const failures = [];
try {
  const settledIn = (page) => page.waitForFunction(() => !/Cargando|Compilando/.test(document.getElementById("pg-status").textContent), null, { timeout: 120_000 });
  const open = async (query = "") => {
    const page = await browser.newPage();
    page.on("pageerror", (e) => failures.push(`error de la página: ${e.message}`));
    await page.goto(`${origin}${base}/playground/${query}`);
    await settledIn(page);
    return page;
  };
  // Qué falla en lo que hay en el editor, o null si compila y se pinta.
  const failure = async (page) => {
    const status = await page.textContent("#pg-status");
    const canvases = await page.$$eval("#pg-stage canvas", (c) => c.length);
    // Sin `export { Theme }` el ejemplo no sigue el modo ni el color base de la página.
    if (status.startsWith("Listo") && !status.includes("export { Theme }") && canvases === 1) return null;
    const diagnostics = await page.$$eval("#pg-diagnostics li", (l) => l.map((x) => x.textContent));
    return `${status} ${diagnostics.join(" | ")}`;
  };
  const page = await open();
  const settled = () => settledIn(page);
  const names = await page.$$eval("#pg-example option", (options) => options.map((o) => o.value));
  let ok = 0;
  for (const name of names) {
    await page.selectOption("#pg-example", name);
    await settled();
    const failed = await failure(page);
    if (failed) failures.push(`${name}: ${failed}`);
    else ok++;
  }
  console.log(`Playground: ${ok} de ${names.length} ejemplos compilan y se pintan en el navegador.`);

  // Los ejemplos de cada componente, repartidos entre cuatro pestañas para que no tarde.
  const queue = items.flatMap((i) => i.examples);
  if (queue.length) {
    const total = queue.length;
    // El primero se abre con su enlace: comprueba que la web publica el código de los ejemplos.
    const linked = await open(`?demo=${queue[0].name}`);
    if ((await linked.inputValue("#pg-source")) !== playgroundCode(queue[0].source)) failures.push(`?demo=${queue[0].name} no carga su código`);
    let good = 0;
    await Promise.all([linked, ...(await Promise.all([open(), open(), open()]))].map(async (tab) => {
      for (let example; (example = queue.pop()); ) {
        await tab.fill("#pg-source", playgroundCode(example.source));
        await tab.press("#pg-source", "Control+Enter");
        await settledIn(tab);
        const failed = await failure(tab);
        if (failed) failures.push(`${example.name}: ${failed}`);
        else good++;
      }
      await tab.close();
    }));
    console.log(`Playground: ${good} de ${total} ejemplos de las fichas compilan y se pintan.`);
  }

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
      return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3), (v) => v.toString(16).padStart(2, "0")).join("");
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
  close();
}
if (failures.length) {
  console.error(failures.map((f) => `  - ${f}`).join("\n"));
  process.exit(1);
}

// Lógica del playground que no necesita navegador. Se ejecuta con npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { APP, WRAPPER, entryFor, exampleUrl, playgroundCode, registryUrl, visibleDiagnostics, encodeShare, decodeShare } from "../src/scripts/playground-core.js";

test("una demo se envuelve en una ventana con el tema, para poder cambiar claro/oscuro desde la página", () => {
  const entry = entryFor(`import { Button } from "components/button.slint";\nexport component ButtonDemo inherits HorizontalLayout { Button { text: "Hola"; } }\n`);
  assert.equal(entry.path, WRAPPER);
  // El global tiene que estar exportado en el fichero principal para que set_theme lo encuentre.
  assert.match(entry.source, /export \{ Theme \}/);
  // Con alias: el nombre del usuario no choca con los del envoltorio.
  assert.match(entry.source, /import \{ ButtonDemo as Demo \} from "app\.slint"/);
  assert.match(entry.source, /alignment: center/);
  // La página lee el tamaño natural para no aplastar demos más grandes que el hueco.
  assert.match(entry.source, /out property <length> natural-width: content\.preferred-width;/);
});

test("se muestra el primer componente exportado, como en el renderizador de previews (previews/src/main.rs)", () => {
  const entry = entryFor(`export component Main { }\nexport component Helper { }\n`);
  assert.match(entry.source, /import \{ Main as Demo \}/);
});

test("las directivas fill y top cambian la colocación porque las demos de superposiciones necesitan toda la ventana", () => {
  const fill = entryFor(`//! fill\nexport component D { }`).source;
  assert.match(fill, /Demo \{ width: parent\.width; height: parent\.height; \}/);
  // Una demo que ocupa el hueco no tiene tamaño natural (y un PopupWindow no deja leerlo).
  assert.doesNotMatch(fill, /natural-width/);
  assert.match(entryFor(`//! top\nexport component D { }`).source, /alignment: start/);
});

test("un código que ya es una ventana se compila tal cual (una ventana no puede ir dentro de otra)", () => {
  const source = `export component App inherits Window { }\nexport component Otra inherits Window { }`;
  // Se pide por nombre: el compilador no garantiza el orden de los componentes exportados.
  assert.deepEqual(entryFor(source), { path: APP, source, component: "App" });
});

test("sin componente exportado no hay nada que mostrar", () => {
  assert.equal(entryFor(`component Interno { }`), null);
});

test("los imports de ui/ salen de los ficheros crudos del registro y nada más", () => {
  assert.equal(registryUrl("/ui/components/button.slint", "/Shadcn-Slint/"), "/Shadcn-Slint/r/files/components/button.slint");
  assert.equal(registryUrl("/ui/theme/tokens.slint", "/Shadcn-Slint"), "/Shadcn-Slint/r/files/theme/tokens.slint");
  // Fuera del registro o escapando de él: que lo reporte el compilador como no encontrado.
  assert.equal(registryUrl("/ui/otra/cosa.slint", "/"), null);
  assert.equal(registryUrl("/ui/components/../../secreto.slint", "/"), null);
  assert.equal(registryUrl("/etc/passwd", "/"), null);
});

test("solo se enseñan los errores y los avisos del código del usuario, que es lo que puede arreglar", () => {
  const shown = visibleDiagnostics([
    { level: "warning", message: "No edition is set", file: "", line: 0, column: 0 },
    { level: "warning", message: "binding por defecto", file: "/ui/components/icon.slint", line: 21, column: 11 },
    { level: "warning", message: "propiedad sin usar", file: APP, line: 3, column: 5 },
    { level: "error", message: "Unknown property", file: "/ui/components/button.slint", line: 4, column: 1 },
  ]);
  assert.deepEqual(shown.map((d) => `${d.level} ${d.file}`), ["warning app.slint", "error components/button.slint"]);
  // Un error sin fichero no se atribuye al código del usuario.
  assert.equal(visibleDiagnostics([{ level: "error", message: "x", file: "", line: 0, column: 0 }])[0].file, "");
});

test("un enlace compartido devuelve exactamente el mismo código, acentos incluidos", async () => {
  const code = `export component Demo { Text { text: "Añadir canción ✓"; } }\n`.repeat(20);
  const encoded = await encodeShare(code);
  assert.match(encoded, /^[\w-]+$/, "solo caracteres seguros en una URL");
  assert.ok(encoded.length < code.length, "comprimido para que el enlace no sea enorme");
  assert.equal(await decodeShare(encoded), code);
});

test("un ejemplo de ?demo= solo puede apuntar a los que publica la web", () => {
  assert.equal(exampleUrl("button/con-avatar", "/Shadcn-Slint/"), "/Shadcn-Slint/r/examples/button/con-avatar.slint");
  for (const name of [null, "button", "../button/x", "button/../../x", "//evil.com/x", "a/b/c"]) assert.equal(exampleUrl(name, "/b"), null);
});

test("en el editor solo quedan las directivas que colocan la demo", () => {
  assert.equal(playgroundCode("//! title: Uno\n//! size: 10x10\n//! fill\nexport component D { }\n"), "//! fill\nexport component D { }\n");
});

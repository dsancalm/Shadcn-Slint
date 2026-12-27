// Lógica pura del playground (sin DOM ni WASM), para poder probarla con `node --test`.

/** Ruta virtual del fichero que edita el usuario: hace de su `ui/app.slint`. */
export const APP = "/ui/app.slint";
/** Ruta virtual del fichero que envuelve la demo en una ventana con el tema. */
export const WRAPPER = "/ui/__playground.slint";

/**
 * Qué compilar para `source`: el envoltorio con el tema, o el propio código si ya es una
 * ventana (`inherits Window`). `null` si no exporta ningún componente.
 * Como en las previews, se muestra el primer `export component` del fichero.
 */
export function entryFor(source) {
  const exported = /^\s*export\s+component\s+([A-Za-z_][\w-]*)(?:\s+inherits\s+([A-Za-z_][\w-]*))?/m.exec(source);
  if (!exported) return null;
  const [, name, base] = exported;
  if (base === "Window") return { path: APP, source, component: name };
  const directive = (d) => new RegExp(`^//! *${d} *$`, "m").test(source);
  const fill = directive("fill");
  // Con fill la demo mide lo que el hueco; si no, la página no hace la ventana más pequeña
  // que su tamaño natural.
  const natural = fill
    ? ""
    : `out property <length> natural-width: content.preferred-width;
    out property <length> natural-height: content.preferred-height;`;
  const body = fill
    ? `Demo { width: parent.width; height: parent.height; }`
    : `content := VerticalLayout {
        alignment: ${directive("top") ? "start" : "center"};
        padding: 24px;
        HorizontalLayout { alignment: center; Demo { } }
    }`;
  return {
    path: WRAPPER,
    component: "PlaygroundWindow",
    source: `import { Theme } from "theme/tokens.slint";
import { ${name} as Demo } from "app.slint";
export { Theme }
export component PlaygroundWindow inherits Window {
    background: Theme.background;
    default-font-family: Theme.font-sans;
    ${natural}
    ${body}
}
`,
  };
}

/**
 * Código de una demo tal como lo enseña el editor. De las directivas `//!` solo quedan `fill`
 * y `top`, que deciden cómo se coloca, porque las demás solo sirven para la captura.
 */
export const playgroundCode = (source) =>
  source.split("\n").filter((l) => !l.startsWith("//!") || /^\/\/! *(fill|top) *$/.test(l)).join("\n").trim() + "\n";

/** URL del código de un ejemplo (`<item>/<slug>`, el valor de `?demo=`). `null` si no tiene esa forma. */
export const exampleUrl = (name, base) => (/^[\w-]+\/[\w-]+$/.test(name ?? "") ? `${base.replace(/\/?$/, "/")}r/examples/${name}.slint` : null);

/**
 * URL de un fichero importado: lo que cuelga de `ui/` sale de los ficheros crudos que la
 * web publica en `r/files/`. `null` para cualquier otra ruta (el compilador dará el error).
 */
export function registryUrl(file, base) {
  const m = /^\/ui\/((?:theme|components|blocks)\/[\w./-]+\.slint)$/.exec(file);
  if (!m || m[1].split("/").includes("..")) return null;
  return `${base.replace(/\/?$/, "/")}r/files/${m[1]}`;
}

/**
 * Diagnósticos que interesan al usuario: los errores de cualquier fichero y los avisos de
 * su código. Los avisos de los componentes del registro o del compilador sin fichero
 * (como el de la edición de Slint) no los puede arreglar desde aquí.
 */
export function visibleDiagnostics(list) {
  return list
    .filter((d) => d.level === "error" || d.file === APP)
    .map((d) => ({ ...d, file: d.file.replace(/^\/ui\//, "") }));
}

const toBase64Url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64Url = (text) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

/** Codifica el código para el fragmento `#code=` de un enlace compartido (deflate + base64url). */
export async function encodeShare(code) {
  return toBase64Url(await pipe(new TextEncoder().encode(code), new CompressionStream("deflate-raw")));
}

/** Inverso de `encodeShare`. Lanza si el texto no es un código válido. */
export async function decodeShare(text) {
  return new TextDecoder().decode(await pipe(fromBase64Url(text), new DecompressionStream("deflate-raw")));
}

// Blanks the «Made with Slint» logo inside the playground's WebAssembly: its license
// (CC BY-ND 4.0) forbids derivatives and the rest of the engine is GPL-3.0. Slint embeds the
// files as they are, so an empty SVG of the same length replaces them without a patched Slint.
// Only the `AboutSlint` widget shows the logo. Part of `npm run playground`.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const WASM = "public/wasm/shadcn_slint_playground_bg.wasm";
const metadata = JSON.parse(execFileSync("cargo", ["metadata", "--manifest-path", "playground/Cargo.toml", "--locked", "--format-version", "1"], { encoding: "utf8", maxBuffer: 2 ** 28, stdio: ["ignore", "pipe", "inherit"] }));
const dir = path.join(path.dirname(metadata.packages.find((p) => p.name === "i-slint-compiler").manifest_path), "widgets", "common");
const logos = readdirSync(dir).filter((f) => f.endsWith(".svg"));
if (!logos.length) throw new Error(`Slint ya no trae su logo en ${dir}: este script sobra`);

const wasm = readFileSync(WASM);
for (const name of logos) {
  const logo = readFileSync(path.join(dir, name));
  let at = wasm.indexOf(logo);
  if (at < 0) throw new Error(`${name} no está tal cual en ${WASM}: comprueba cómo lo incluye ahora Slint`);
  for (; at >= 0; at = wasm.indexOf(logo, at)) wasm.write('<svg xmlns="http://www.w3.org/2000/svg"/>'.padEnd(logo.length), at);
}
writeFileSync(WASM, wasm);
console.log(`Logo de Slint quitado del motor (${logos.length} ficheros).`);

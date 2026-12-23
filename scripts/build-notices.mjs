// Writes THIRD-PARTY-NOTICES.md: everything of others that the website ships.
// Run it after `astro build`: Vite's license report (astro.config.mjs) says which
// npm packages end up in the browser's JavaScript. Fonts are CSS, which that
// report skips, so they come from package-lock.json. The playground's crates come
// from `cargo about`, which reads playground/Cargo.lock (settings in about.toml).
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const read = (file) => readFileSync(file, "utf8");
const json = (file) => JSON.parse(read(file));

/** Copyright lines of a license text: skips its templates (`Copyright <year>`) and the GPL's own. */
const holders = (text) => [...new Set((text.match(/^[\s*]*Copyright (?!Holder|notices)(?:\([cC]\)|©)?[ \d,–-]*\p{L}.*$/gmu) ?? []).map((line) => line.replace(/^[\s*]+|(?: or)?\s*$/g, "")))]
  .filter((line) => !line.includes("Free Software Foundation"));

const lock = json("package-lock.json").packages;
const npmEntry = (name) => {
  const dir = `node_modules/${name}`;
  const { version, license } = lock[dir];
  const text = read(path.join(dir, "LICENSE")).trim();
  return { name, version, license, copyright: holders(text).join("; "), url: `https://www.npmjs.com/package/${name}`, text };
};
const fonts = Object.keys(lock).filter((dir) => dir.startsWith("node_modules/@fontsource")).map((dir) => npmEntry(dir.slice("node_modules/".length)));
const scripts = json("dist/.vite/license.json").map(({ name, version, identifier, text }) => {
  if (!text) throw new Error(`${name}: el paquete no trae su licencia`);
  return { name, version, license: identifier, copyright: holders(text).join("; "), url: `https://www.npmjs.com/package/${name}`, text };
});

const about = JSON.parse(execFileSync("cargo", ["about", "generate", "--manifest-path", "playground/Cargo.toml", "--locked", "--fail", "--format", "json"], { encoding: "utf8", maxBuffer: 2 ** 28, stdio: ["ignore", "pipe", "inherit"] }));
const own = "shadcn-slint-playground";
// When a crate's license file has extra text (libm, chrono), cargo about doesn't recognize it and falls
// back to the empty template, without the holders. Those crates get the files they ship instead.
const ownFiles = ({ manifest_path }) => {
  const dir = path.dirname(manifest_path);
  return readdirSync(dir, { withFileTypes: true }).filter((f) => f.isFile() && /^(licen[cs]e|copying)/i.test(f.name)).map((f) => read(path.join(dir, f.name)).trim()).join("\n\n");
};
const licenses = about.licenses
  .flatMap((l) => {
    if (!l.text.includes("<copyright holders>")) return [l];
    const [shipped, bare] = [true, false].map((has) => l.used_by.filter((u) => Boolean(ownFiles(u.crate)) === has));
    return [...shipped.map((u) => ({ name: `${l.name}, según ${u.crate.name}`, text: ownFiles(u.crate), used_by: [u] })), { ...l, used_by: bare }];
  })
  .map((l) => ({ ...l, crates: l.used_by.map((u) => `${u.crate.name} ${u.crate.version}`).filter((c) => !c.startsWith(`${own} `)).sort() }))
  .filter((l) => l.crates.length);
const crates = about.crates.filter((c) => c.package.name !== own).map(({ package: { name, version, authors, repository }, license }) => {
  const used = licenses.filter((l) => l.crates.includes(`${name} ${version}`));
  const found = used.flatMap((l) => holders(l.text));
  const people = authors.map((a) => a.replace(/\s*<.*>/, "")).join(", ");
  return { name, version, license, copyright: found.join("; ") || people || "Su licencia no nombra a ningún titular", url: repository ?? `https://crates.io/crates/${name}` };
});

const cell = (text) => text.replace(/[|<>]/g, (c) => ({ "|": "\\|", "<": "&lt;", ">": "&gt;" })[c]);
const table = (entries) => [
  "| Nombre | Versión | Licencia (SPDX) | Copyright |",
  "|---|---|---|---|",
  ...entries.map((e) => `| [${e.name}](${e.url}) | ${e.version} | ${cell(e.license)} | ${cell(e.copyright)} |`),
].join("\n");
const fence = (text) => `\`\`\`\`text\n${text.trim().replace(/\r\n/g, "\n")}\n\`\`\`\``;
const texts = (entries) => entries.map((e) => `### ${e.name} ${e.version} (${e.license})\n\n${fence(e.text)}`).join("\n\n");

writeFileSync("THIRD-PARTY-NOTICES.md", `# Avisos de terceros

<!-- Generado con \`npm run notices\`. No lo edites a mano. -->

Lo que la web de shadcn-slint distribuye y no es nuestro. Los componentes de \`registry/\` no llevan nada de terceros: puedes copiarlos sin este fichero. Tampoco están aquí las herramientas que solo se usan para construir la web, porque no se distribuyen.

## Fuentes de la web

${table(fonts)}

${texts(fonts)}

## JavaScript de la web

${scripts.length ? `${table(scripts)}\n\n${texts(scripts)}` : "El JavaScript que llega al navegador es todo de este repositorio."}

## Motor del playground (WebAssembly)

\`shadcn_slint_playground_bg.wasm\` enlaza el intérprete de Slint y las crates de la tabla. De las licencias de Slint usamos la GPL-3.0, así que el fichero, como conjunto, se distribuye con GPL-3.0. Su código fuente es la carpeta [\`playground/\`](https://github.com/dsancalm/Shadcn-Slint/tree/main/playground) más las versiones fijadas en \`playground/Cargo.lock\`. También incluye:

- La fuente Inter, dentro de la crate \`i-slint-common\`: Copyright 2020 The Inter Project Authors, OFL-1.1-RFN. El texto de la licencia es el mismo que el de arriba.
- La biblioteca estándar de [Rust](https://github.com/rust-lang/rust): MIT OR Apache-2.0, The Rust Project Contributors.

${table(crates)}

${licenses.map((l) => `### ${l.name}\n\nCrates: ${l.crates.join(", ")}.\n\n${fence(l.text)}`).join("\n\n")}
`);
console.log(`THIRD-PARTY-NOTICES.md: ${fonts.length} fuentes, ${scripts.length} paquetes de JavaScript y ${crates.length} crates.`);

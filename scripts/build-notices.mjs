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
const licenses = about.licenses
  .map((l) => ({ ...l, crates: l.used_by.map((u) => `${u.crate.name} ${u.crate.version}`).filter((c) => !c.startsWith(`${own} `)).sort() }))
  .filter((l) => l.crates.length);
// Without a file it recognizes, cargo about falls back to a template that names nobody.
const unnamed = licenses.filter((l) => !l.source_path && l.text.includes("<copyright holders>")).flatMap((l) => l.crates);
if (unnamed.length) throw new Error(`Sin titular en su licencia: ${unnamed.join(", ")}. Añade su fichero en playground/about.toml ([crate.clarify])`);
const crates = about.crates.filter((c) => c.package.name !== own).map(({ package: { name, version, authors, repository }, license }) => {
  const used = licenses.filter((l) => l.crates.includes(`${name} ${version}`));
  const found = used.flatMap((l) => holders(l.text));
  const people = authors.map((a) => a.replace(/\s*<.*>/, "")).join(", ");
  return { name, version, license, copyright: found.join("; ") || people || "Su licencia no nombra a ningún titular", url: repository ?? `https://crates.io/crates/${name}` };
});

// What some crates embed from others: no tool reports it, their own repository does
// (https://github.com/slint-ui/slint/blob/master/REUSE.toml for Slint). Its logo, in
// widgets/common, is not listed: scripts/strip-slint-logo.mjs takes it out.
const crate = (name) => {
  const found = about.crates.map((c) => c.package).filter((p) => p.name === name);
  return { version: `en ${name} ${found.map((p) => p.version).join(" y ")}`, dir: path.dirname(found[0].manifest_path) };
};
const compiler = crate("i-slint-compiler");
const glyphs = crate("read-fonts");
const icons = readdirSync(path.join(compiler.dir, "widgets"), { recursive: true }).filter((f) => f.endsWith(".svg")).map((f) => path.dirname(f));
const known = ["common", "cosmic", "cupertino", "fluent", "material", "qt"];
if ([...new Set(icons)].sort().join() !== known.join()) throw new Error("Slint ha cambiado las carpetas de iconos de sus widgets: revisa su REUSE.toml y la lista de abajo");
const embedded = [
  { name: "Inter", version: crate("i-slint-common").version, license: "OFL-1.1-RFN", copyright: "Copyright 2020 The Inter Project Authors", url: "https://github.com/rsms/inter" },
  { name: "Fluent UI System Icons", version: compiler.version, license: "MIT", copyright: "Copyright (c) 2020 Microsoft Corporation", url: "https://github.com/microsoft/fluentui-system-icons" },
  { name: "Material Icons", version: compiler.version, license: "Apache-2.0", copyright: "Material Icons", url: "https://github.com/material-icons/material-icons" },
  { name: "Cosmic Icons", version: compiler.version, license: "CC-BY-SA-4.0", copyright: "System76", url: "https://github.com/pop-os/cosmic-icons" },
  { name: "Adobe Glyph List", version: glyphs.version, license: "BSD-3-Clause", copyright: "Copyright 2002-2019 Adobe", url: "https://github.com/adobe-type-tools/agl-aglfn" },
  { name: "Biblioteca estándar de Rust", version: "la de la compilación", license: "MIT OR Apache-2.0", copyright: "The Rust Project Contributors", url: "https://github.com/rust-lang/rust" },
];
// Not shipped by the website, but copied into the repository.
const documents = [
  { name: "Contributor Covenant", version: "3.0", license: "CC-BY-SA-4.0", copyright: "Organization for Ethical Source", url: "https://www.contributor-covenant.org/version/3/0/" },
];
const mit = read(path.join(compiler.dir, "LICENSES", "MIT.txt")).replace(/^Copyright .*$/m, embedded[1].copyright);
const agl = read(path.join(glyphs.dir, "data", "glyphlist.txt")).match(/^(#.*\n)+/)[0].replace(/^# ?/gm, "");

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

Lo que la web de shadcn-slint distribuye y no es nuestro. Los componentes de \`registry/\` no llevan nada de terceros: puedes copiarlos sin este fichero. Al final están los textos de otros que hay en el repositorio. No aparecen las herramientas que solo se usan para construir la web, porque no se distribuyen.

## Fuentes de la web

${table(fonts)}

${texts(fonts)}

## JavaScript de la web

${scripts.length ? `${table(scripts)}\n\n${texts(scripts)}` : "El JavaScript que llega al navegador es todo de este repositorio."}

## Motor del playground (WebAssembly)

\`shadcn_slint_playground_bg.wasm\` enlaza el intérprete de Slint y las crates de la segunda tabla. De las licencias de Slint usamos la GPL-3.0, así que el programa, como conjunto, se distribuye con GPL-3.0. Los recursos de la primera tabla conservan su licencia. Su código fuente es la carpeta [\`playground/\`](https://github.com/dsancalm/Shadcn-Slint/tree/main/playground) más las versiones fijadas en \`playground/Cargo.lock\`.

### Lo que llevan dentro algunas crates

${table(embedded)}

Los iconos van tal como los publica Slint. El texto de la OFL está arriba, el de la Apache 2.0, abajo, y el de la CC BY-SA 4.0, en [creativecommons.org](https://creativecommons.org/licenses/by-sa/4.0/legalcode). El logo «Made with Slint» que trae Slint no se distribuye: se quita al compilar.

#### Fluent UI System Icons (MIT)

${fence(mit)}

#### Adobe Glyph List (BSD-3-Clause)

${fence(agl)}

### Crates

${table(crates)}

${licenses.map((l) => `### ${l.name}\n\nCrates: ${l.crates.join(", ")}.\n\n${fence(l.text)}`).join("\n\n")}

## Textos del repositorio

${table(documents)}

El código de conducta (\`.github/CODE_OF_CONDUCT.md\`) es una adaptación y conserva esa licencia: si lo copias o lo cambias, cita el original y publícalo con CC BY-SA 4.0. Su texto está en [creativecommons.org](https://creativecommons.org/licenses/by-sa/4.0/legalcode).
`);
console.log(`THIRD-PARTY-NOTICES.md: ${fonts.length} fuentes, ${scripts.length} paquetes de JavaScript y ${crates.length} crates.`);

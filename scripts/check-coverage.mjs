// Fails the build if the site stops being 1:1 with registry/:
// every registry item needs its page (showing its full source and usage), its
// demo, both previews (the renderer itself rejects blank frames) and its
// published JSON and raw files, and every .slint file must appear in a code block.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const REG = path.join(ROOT, "registry");
const DIST = path.join(ROOT, "dist");
const registry = JSON.parse(readFileSync(path.join(REG, "registry.json"), "utf8"));
const problems = [];

const html = [];
const walk = (dir) => {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith(".html")) html.push(readFileSync(p, "utf8"));
  }
};
walk(DIST);
const allHtml = html.join("\n");

const decode = (t) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, "&");
// CodeBlock keeps the raw source in a <template>; compare whole contents.
const codeIn = (pageHtml) => [...pageHtml.matchAll(/<template>([\s\S]*?)<\/template>/g)].map((m) => decode(m[1]).trim());
const shows = (codes, content) => codes.some((c) => c.includes(content.trim()));

for (const [name, spec] of Object.entries(registry.components)) {
  const section = spec.type === "registry:block" ? "blocks" : "components";
  const page = path.join(DIST, "docs", section, name, "index.html");
  if (!existsSync(page)) {
    problems.push(`sin página: ${name}`);
  } else {
    // The item's own page must carry its full source (manual install) and usage.
    const codes = codeIn(readFileSync(page, "utf8"));
    for (const rel of spec.files) {
      if (!shows(codes, readFileSync(path.join(REG, rel), "utf8"))) problems.push(`${name}: su página no muestra ${rel}`);
    }
    if (!codes.some((c) => c.includes(`from "${spec.files[0]}"`))) problems.push(`${name}: su página no muestra el import de uso`);
  }
  if (!existsSync(path.join(ROOT, "previews/demos", `${name}.slint`))) problems.push(`sin demo: ${name}`);
  for (const mode of ["dark", "light"]) {
    if (!existsSync(path.join(DIST, "previews", `${name}-${mode}.png`))) problems.push(`sin preview ${mode}: ${name}`);
  }
  if (!existsSync(path.join(DIST, "r", `${name}.json`))) problems.push(`sin item de registro: ${name}`);
  for (const rel of spec.files) {
    if (!existsSync(path.join(DIST, "r", "files", rel))) problems.push(`sin fichero descargable: r/files/${rel}`);
  }
}
if (!existsSync(path.join(DIST, "r", "theme.json"))) problems.push("sin item de registro: theme");
if (!existsSync(path.join(DIST, "r", "registry.json"))) problems.push("sin índice del registro: r/registry.json");

const shownCode = codeIn(allHtml);
const isShown = (content) => shows(shownCode, content);

const slintFiles = [];
const collect = (dir, rel = "") => {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    const r = rel ? `${rel}/${f}` : f;
    if (statSync(p).isDirectory()) collect(p, r);
    else if (f.endsWith(".slint")) slintFiles.push(r);
  }
};
collect(REG);
for (const rel of slintFiles) {
  if (!isShown(readFileSync(path.join(REG, rel), "utf8"))) problems.push(`código no mostrado en la web: ${rel}`);
}
// The icon-paths demo is the icon catalogue: every IconPaths entry must be in it.
const iconDemo = readFileSync(path.join(ROOT, "previews/demos/icon-paths.slint"), "utf8");
for (const [, icon] of readFileSync(path.join(REG, "components/icon-paths.slint"), "utf8").matchAll(/out property <string> ([\w-]+):/g)) {
  if (!iconDemo.includes(`IconPaths.${icon} `) && !iconDemo.includes(`IconPaths.${icon}}`)) problems.push(`icono sin mostrar en la demo icon-paths: ${icon}`);
}

if (problems.length) {
  console.error(`La web no cubre todo el registro:\n  - ${problems.join("\n  - ")}`);
  process.exit(1);
}
console.log(`Cobertura OK: ${Object.keys(registry.components).length} items + tema, ${slintFiles.length} ficheros .slint con su código y su descarga, previews claro/oscuro.`);

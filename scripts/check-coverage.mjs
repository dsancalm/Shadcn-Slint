// Fails the build if the site stops being 1:1 with the slintcn package:
// every registry item needs its page, its demo and both previews, and the full
// source of every .slint file, usage snippet and config file the package ships
// must appear in a code block.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const REG = path.join(ROOT, "node_modules/slintcn/registry/default");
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

for (const [name, spec] of Object.entries(registry.components)) {
  const section = spec.type === "registry:block" ? "blocks" : "components";
  if (!existsSync(path.join(DIST, "docs", section, name, "index.html"))) problems.push(`sin página: ${name}`);
  if (!existsSync(path.join(ROOT, "previews/demos", `${name}.slint`))) problems.push(`sin demo: ${name}`);
  for (const mode of ["dark", "light"]) {
    if (!existsSync(path.join(DIST, "previews", `${name}-${mode}.png`))) problems.push(`sin preview ${mode}: ${name}`);
  }
  if (!existsSync(path.join(DIST, "r", `${name}.json`))) problems.push(`sin item de registro: ${name}`);
}
if (!existsSync(path.join(DIST, "r", "theme.json"))) problems.push("sin item de registro: theme");

// CodeBlock keeps the raw source in a <template>; compare whole file contents.
const decode = (t) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, "&");
const shownCode = [...allHtml.matchAll(/<template>([\s\S]*?)<\/template>/g)].map((m) => decode(m[1]).trim());
const isShown = (content) => shownCode.some((c) => c.includes(content.trim()));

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
const PKG = path.join(ROOT, "node_modules/slintcn");
const extraFiles = ["templates/slintcn.json", "schema/registry.schema.json", "registry/directory.json"];
for (const rel of extraFiles) {
  if (!isShown(readFileSync(path.join(PKG, rel), "utf8"))) problems.push(`fichero del paquete no mostrado en la web: ${rel}`);
}
const { usage } = await import(path.join(PKG, "scripts/docs-usage.mjs"));
for (const [name, code] of Object.entries(usage)) {
  if (!isShown(code)) problems.push(`snippet de uso no mostrado: ${name}`);
}

if (problems.length) {
  console.error(`La web no cubre todo el paquete slintcn:\n  - ${problems.join("\n  - ")}`);
  process.exit(1);
}
console.log(`Cobertura OK: ${Object.keys(registry.components).length} items + tema, ${slintFiles.length} ficheros .slint con su código, ${Object.keys(usage).length} snippets de uso, ${extraFiles.length} ficheros de configuración, previews claro/oscuro.`);

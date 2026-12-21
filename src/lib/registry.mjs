// Single source of the site's data: everything is read from the installed
// `slintcn` npm package, so bumping its version (Dependabot) refreshes the docs.
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseSlintApi } from "./slint-api.mjs";
import { categories, categoryOrder, descriptions } from "../data/es.mjs";

const ROOT = process.cwd();
const PKG = path.join(ROOT, "node_modules", "slintcn");
const REG = path.join(PKG, "registry", "default");
const DEMOS = path.join(ROOT, "previews", "demos");

const read = (p) => readFileSync(p, "utf8");
const pkg = JSON.parse(read(path.join(PKG, "package.json")));
const registry = JSON.parse(read(path.join(REG, "registry.json")));
const a11y = JSON.parse(read(path.join(REG, "a11y.json")));
const { usage } = await import(path.join(PKG, "scripts", "docs-usage.mjs"));

export const version = pkg.version;
export const slintVersion = registry.slintVersion;
export const upstream = { homepage: pkg.homepage, repository: pkg.repository.url.replace(/^git\+|\.git$/g, ""), license: pkg.license, author: pkg.author };

/** All registry items except the theme, with their resolved docs data. */
export const items = Object.entries(registry.components).map(([name, spec]) => {
  const files = spec.files.map((rel) => ({ path: rel, content: read(path.join(REG, rel)) }));
  // Every item has a demo; its `//!` directives only drive the screenshot.
  const demo = read(path.join(DEMOS, `${name}.slint`)).split("\n").filter((l) => !l.startsWith("//!")).join("\n").trim() + "\n";
  const api = files.map((f) => parseSlintApi(f.content));
  return {
    name,
    title: spec.title,
    type: spec.type,
    category: spec.category,
    categoryLabel: categories[spec.category] ?? spec.category,
    description: descriptions[name] ?? spec.description,
    requires: spec.requires ?? [],
    files,
    demo,
    usage: usage[name] ?? null,
    a11y: a11y[name] ?? null,
    api: {
      enums: api.flatMap((a) => a.enums),
      structs: api.flatMap((a) => a.structs),
      components: api.flatMap((a) => a.components),
    },
  };
});

export const byName = Object.fromEntries(items.map((i) => [i.name, i]));
export const isBlock = (item) => item.type === "registry:block";
export const components = items.filter((i) => !isBlock(i));
export const blocks = items.filter(isBlock);
/** Components a user installs directly (internal helpers come in as deps). */
export const uiComponents = components.filter((c) => c.category !== "internal");

/** Site path of an item's docs page. */
export const itemPath = (item) => `docs/${isBlock(item) ? "blocks" : "components"}/${item.name}/`;

/** "Primeros pasos" pages, shared by the sidebar and the ⌘K search. */
export const docsPages = [
  { label: "Introducción", path: "docs/" },
  { label: "Instalación", path: "docs/installation/" },
  { label: "Tema y colores", path: "docs/theming/" },
  { label: "CLI y registro", path: "docs/cli/" },
  { label: "Todos los componentes", path: "docs/components/" },
  { label: "Bloques", path: "docs/blocks/" },
];

export const theme = {
  files: registry.theme.files.map((rel) => ({ path: rel, content: read(path.join(REG, rel)) })),
  palettes: ["neutral", "zinc", "slate", "stone"].map((name) => {
    const file = name === "neutral" ? "theme/palette.slint" : `theme/palette-${name}.slint`;
    const content = read(path.join(REG, file));
    const colors = [...content.matchAll(/property\s*<color>\s*(neutral-\d+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => ({ name: m[1], value: m[2] }));
    return { name, file, content, colors };
  }),
};

/** Components grouped for the sidebar, in a stable category order. */
export const componentGroups = categoryOrder
  .map((cat) => ({ category: cat, label: categories[cat], items: components.filter((c) => c.category === cat).sort((a, b) => a.title.localeCompare(b.title)) }))
  .filter((g) => g.items.length);

/** Every item `name` pulls in, dependencies first (mirrors `slintcn add`). */
export function installOrder(name) {
  const out = [];
  const seen = new Set();
  const visit = (n) => {
    if (seen.has(n)) return;
    seen.add(n);
    if (n !== "theme") for (const dep of registry.components[n]?.requires ?? []) visit(dep);
    out.push(n);
  };
  visit(name);
  return out;
}

/** Package files shown verbatim (config template, registry schema, community directory). */
export const packageFiles = Object.fromEntries(
  ["templates/slintcn.json", "schema/registry.schema.json", "registry/directory.json"].map((rel) => [rel, read(path.join(PKG, rel))]),
);
export const communityRegistries = JSON.parse(packageFiles["registry/directory.json"]).registries;

/** Where `slintcn add` writes a registry file with the default slintcn.json. */
export const installedPath = (rel) => `ui/slintcn/${rel}`;

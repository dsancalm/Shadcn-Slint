// Single source of the site's data: the repo's own `registry/` (index in
// registry.json, sources next to it) plus the demos in previews/demos.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseSlintApi } from "./slint-api.mjs";
import { categories } from "../data/es.mjs";

const ROOT = process.cwd();
const REGISTRY_DIR = path.join(ROOT, "registry");
const DEMOS = path.join(ROOT, "previews", "demos");

const read = (p) => readFileSync(p, "utf8");
const registry = JSON.parse(read(path.join(REGISTRY_DIR, "registry.json")));
/** The raw index (registry/registry.json). */
export const registryIndex = registry;

export const slintVersion = registry.slintVersion;
export const license = registry.license;

/** A demo's code as the docs show it: its `//!` directives only drive the screenshot and the playground's layout. */
const withoutDirectives = (source) => source.split("\n").filter((l) => !l.startsWith("//!")).join("\n").trim() + "\n";

/** The examples of an item (previews/demos/<item>/<slug>.slint), the shortest code first. */
function examplesOf(item) {
  const dir = path.join(DEMOS, item);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".slint")).map((f) => {
    const name = `${item}/${f.slice(0, -6)}`;
    const source = read(path.join(dir, f));
    const title = source.match(/^\/\/! title: (.+)$/m)?.[1];
    if (!title) throw new Error(`previews/demos/${name}.slint: falta la directiva //! title`);
    return { name, title, source, demo: withoutDirectives(source) };
  }).sort((a, b) => a.demo.length - b.demo.length || a.name.localeCompare(b.name));
}

/** All registry items except the theme, with their resolved docs data. */
export const items = Object.entries(registry.components).map(([name, spec]) => {
  const files = spec.files.map((rel) => ({ path: rel, content: read(path.join(REGISTRY_DIR, rel)) }));
  // Every item has a demo.
  const demoSource = read(path.join(DEMOS, `${name}.slint`));
  // Re-exports and empty subclasses (toast.slint) resolve against the file they import.
  const api = files.map((f) => parseSlintApi(f.content, (spec) => read(path.join(REGISTRY_DIR, path.dirname(f.path), spec))));
  // "Uso": the import line for everything the item's files export.
  const usage = files.map((f, i) => {
    const names = [...api[i].components, ...api[i].enums, ...api[i].structs].map((x) => x.name);
    return names.length ? `import { ${names.join(", ")} } from "${f.path}";` : null;
  }).filter(Boolean).join("\n");
  return {
    name,
    title: spec.title,
    type: spec.type,
    category: spec.category,
    categoryLabel: categories[spec.category] ?? spec.category,
    description: spec.description,
    requires: spec.requires ?? [],
    files,
    demo: withoutDirectives(demoSource),
    demoSource,
    examples: examplesOf(name),
    usage: usage || null,
    a11y: spec.a11y ?? null,
    api: {
      enums: api.flatMap((a) => a.enums),
      structs: api.flatMap((a) => a.structs),
      components: api.flatMap((a) => a.components),
    },
  };
});

export const byName = Object.fromEntries(items.map((i) => [i.name, i]));

// registry.json lists every source and every demo is an item: nothing is left out of the site.
const listed = new Set([...registry.theme.files, ...items.flatMap((i) => i.files.map((f) => f.path))]);
const unlisted = readdirSync(REGISTRY_DIR, { recursive: true }).filter((f) => f.endsWith(".slint") && !listed.has(f.split(path.sep).join("/")));
const orphanDemos = readdirSync(DEMOS).filter((f) => !byName[f.replace(/\.slint$/, "")]);
if (unlisted.length || orphanDemos.length) throw new Error(`Fuera de registry.json: ${[...unlisted, ...orphanDemos.map((d) => `previews/demos/${d}`)].join(", ")}`);

// The icon-paths demo is the icon catalogue: every IconPaths entry must be in it.
const iconDemo = byName["icon-paths"].demoSource;
const missingIcons = byName["icon-paths"].api.components.find((c) => c.name === "IconPaths").properties
  .map((p) => p.name).filter((icon) => !iconDemo.includes(`IconPaths.${icon} `) && !iconDemo.includes(`IconPaths.${icon}}`));
if (missingIcons.length) throw new Error(`Iconos sin mostrar en la demo icon-paths: ${missingIcons.join(", ")}`);
export const isBlock = (item) => item.type === "registry:block";
export const components = items.filter((i) => !isBlock(i));
export const blocks = items.filter(isBlock);
/** Components a user installs directly (internal helpers come in as deps). */
export const uiComponents = components.filter((c) => c.category !== "internal");

/** Site path of an item's docs page. */
export const itemPath = (item) => `docs/${isBlock(item) ? "blocks" : "components"}/${item.name}/`;

/** Items with an examples page, and its path. */
export const withExamples = items.filter((i) => i.examples.length).sort((a, b) => a.title.localeCompare(b.title));
export const examplesPath = (item) => `${itemPath(item)}examples/`;

/** "Primeros pasos" pages, shared by the sidebar and the ⌘K search. */
export const docsPages = [
  { label: "Introducción", path: "docs/" },
  { label: "Instalación", path: "docs/installation/" },
  { label: "Tema y colores", path: "docs/theming/" },
  { label: "Registro", path: "docs/registry/" },
  { label: "Todos los componentes", path: "docs/components/" },
  { label: "Ejemplos", path: "docs/examples/" },
  { label: "Bloques", path: "docs/blocks/" },
];

const themeFiles = registry.theme.files.map((rel) => ({ path: rel, content: read(path.join(REGISTRY_DIR, rel)) }));
const paletteSource = themeFiles.find((f) => f.path === "theme/palette.slint").content;
const tokensSource = themeFiles.find((f) => f.path === "theme/tokens.slint").content;
const enumValues = (name) => tokensSource.match(new RegExp(`enum ${name} \\{([^}]*)\\}`))[1].split(",").map((v) => v.trim()).filter(Boolean);
// Each colour is a ColorScale literal in palette.slint: `<name>: { c50: #…, … }`.
const scale = (name) => {
  const body = paletteSource.match(new RegExp(`<ColorScale>\\s*${name}:\\s*\\{([^}]*)\\}`))[1];
  return { name, colors: [...body.matchAll(/c(\d+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => ({ name: m[1], value: m[2] })) };
};
export const theme = {
  files: themeFiles,
  // The base colours are BaseColor in tokens.slint; the theme colours, ThemeColor without `default`.
  palettes: enumValues("BaseColor").map(scale),
  themeColors: enumValues("ThemeColor").filter((v) => v !== "default").map(scale),
};

/** Components grouped for the sidebar, in the order of `categories` (blocks are not components, so theirs stays empty). */
export const componentGroups = Object.entries(categories)
  .map(([cat, label]) => ({ category: cat, label, items: components.filter((c) => c.category === cat).sort((a, b) => a.title.localeCompare(b.title)) }))
  .filter((g) => g.items.length);

/** Every item `name` pulls in, dependencies first. */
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

/** Where an item file goes in the user's project (registry/ is copied into ui/). */
export const installedPath = (rel) => `ui/${rel}`;

/** Paths (relative to ui/) of every file `name` needs, theme included. */
export const installPaths = (name) => [
  ...theme.files.map((f) => f.path),
  ...installOrder(name).flatMap((n) => (n === "theme" ? [] : byName[n].files.map((f) => f.path))),
];

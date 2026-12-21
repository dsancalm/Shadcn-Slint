// Single source of the site's data: the repo's own `registry/` (index in
// registry.json, sources next to it) plus the demos in previews/demos.
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseSlintApi } from "./slint-api.mjs";
import { categories, categoryOrder } from "../data/es.mjs";

const ROOT = process.cwd();
const REGISTRY_DIR = path.join(ROOT, "registry");
const DEMOS = path.join(ROOT, "previews", "demos");

const read = (p) => readFileSync(p, "utf8");
const registry = JSON.parse(read(path.join(REGISTRY_DIR, "registry.json")));
/** The raw index (registry/registry.json). */
export const registryIndex = registry;

export const slintVersion = registry.slintVersion;
export const license = registry.license;

/** All registry items except the theme, with their resolved docs data. */
export const items = Object.entries(registry.components).map(([name, spec]) => {
  const files = spec.files.map((rel) => ({ path: rel, content: read(path.join(REGISTRY_DIR, rel)) }));
  // Every item has a demo; its `//!` directives only drive the screenshot (and the
  // playground's layout), so the docs show it without them.
  const demoSource = read(path.join(DEMOS, `${name}.slint`));
  const demo = demoSource.split("\n").filter((l) => !l.startsWith("//!")).join("\n").trim() + "\n";
  const api = files.map((f) => parseSlintApi(f.content));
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
    demo,
    demoSource,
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
  { label: "Registro", path: "docs/registry/" },
  { label: "Todos los componentes", path: "docs/components/" },
  { label: "Bloques", path: "docs/blocks/" },
];

const themeFiles = registry.theme.files.map((rel) => ({ path: rel, content: read(path.join(REGISTRY_DIR, rel)) }));
const paletteSource = themeFiles.find((f) => f.path === "theme/palette.slint").content;
export const theme = {
  title: registry.theme.title,
  description: registry.theme.description,
  files: themeFiles,
  // Each base colour is a ColorScale literal in palette.slint: `<name>: { c50: #…, … }`.
  palettes: ["neutral", "zinc", "slate", "stone", "mauve", "olive", "mist", "taupe"].map((name) => {
    const body = paletteSource.match(new RegExp(`<ColorScale>\\s*${name}:\\s*\\{([^}]*)\\}`))[1];
    const colors = [...body.matchAll(/c(\d+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => ({ name: m[1], value: m[2] }));
    return { name, colors };
  }),
  // Colores de tema: los valores de ThemeColor en tokens.slint salvo `default`, cada uno con su escala.
  themeColors: themeFiles
    .find((f) => f.path === "theme/tokens.slint")
    .content.match(/enum ThemeColor \{([^}]*)\}/)[1]
    .split(",")
    .map((v) => v.trim())
    .filter((v) => v && v !== "default")
    .map((name) => {
      const body = paletteSource.match(new RegExp(`<ColorScale>\\s*${name}:\\s*\\{([^}]*)\\}`))[1];
      return { name, colors: [...body.matchAll(/c(\d+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => ({ name: m[1], value: m[2] })) };
    }),
};

/** Components grouped for the sidebar, in a stable category order. */
export const componentGroups = categoryOrder
  .map((cat) => ({ category: cat, label: categories[cat], items: components.filter((c) => c.category === cat).sort((a, b) => a.title.localeCompare(b.title)) }))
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

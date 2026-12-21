// Publishes the registry under public/ for remote installs, in the shape of a
// shadcn/ui registry (https://ui.shadcn.com/docs/registry):
//   public/r/files/<path>    every source file, raw (for curl)
//   public/r/<name>.json     one registry item per item, files with their content
//   public/r/registry.json   the registry index (`items`, files without content)
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import config from "../astro.config.mjs";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "registry");
const OUT = path.join(ROOT, "public", "r");
const SITE = new URL(`${config.base.replace(/\/?$/, "/")}`, config.site).href;
const source = JSON.parse(readFileSync(path.join(SRC, "registry.json"), "utf8"));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const dir of ["theme", "components", "blocks"]) cpSync(path.join(SRC, dir), path.join(OUT, "files", dir), { recursive: true });

// Custom registry dependencies are referenced by the URL of their item.
const itemUrl = (name) => `${SITE}r/${name}.json`;
const file = (type, withContent) => (rel) => ({
  path: rel,
  type,
  target: `ui/${rel}`,
  ...(withContent && { content: readFileSync(path.join(SRC, rel), "utf8") }),
});

const { theme, components } = source;
const entries = [
  { name: "theme", type: theme.type, title: theme.title, description: theme.description, files: theme.files, fileType: "registry:theme" },
  ...Object.entries(components).map(([name, item]) => ({
    name,
    type: item.type,
    title: item.title,
    description: item.description,
    categories: [item.category],
    registryDependencies: item.requires.map(itemUrl),
    files: item.files,
    fileType: item.type,
    meta: { a11y: item.a11y },
  })),
];
const item = ({ fileType, files, ...rest }, withContent) => ({ ...rest, files: files.map(file(fileType, withContent)) });

for (const entry of entries) {
  writeFileSync(path.join(OUT, `${entry.name}.json`), JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry-item.json", ...item(entry, true) }, null, 2) + "\n");
}
writeFileSync(path.join(OUT, "registry.json"), JSON.stringify({
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: source.name,
  homepage: SITE,
  items: entries.map((e) => item(e, false)),
}, null, 2) + "\n");
console.log(`Registro publicado: ${Object.keys(components).length} items + tema en public/r/`);

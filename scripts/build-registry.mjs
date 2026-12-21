// Publishes the registry under public/ for remote installs:
//   public/r/files/<path>    every source file, raw (for curl)
//   public/r/<name>.json     one item per file, shaped like a shadcn/ui registry item
//   public/r/registry.json   the index, with the items' metadata
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "registry");
const OUT = path.join(ROOT, "public", "r");
const registry = JSON.parse(readFileSync(path.join(SRC, "registry.json"), "utf8"));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const dir of ["theme", "components", "blocks"]) cpSync(path.join(SRC, dir), path.join(OUT, "files", dir), { recursive: true });

const fileEntry = (type) => (rel) => ({ path: rel, type, target: `ui/${rel}`, content: readFileSync(path.join(SRC, rel), "utf8") });
const write = (name, data) => writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(data, null, 2) + "\n");

const { theme, components } = registry;
write("theme", {
  $schema: "https://ui.shadcn.com/schema/registry-item.json",
  name: "theme",
  type: theme.type,
  title: theme.title,
  description: theme.description,
  files: theme.files.map(fileEntry("registry:theme")),
});
for (const [name, item] of Object.entries(components)) {
  write(name, {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name,
    type: item.type,
    title: item.title,
    description: item.description,
    categories: [item.category],
    registryDependencies: item.requires,
    files: item.files.map(fileEntry(item.type)),
  });
}
const { $schema, ...index } = registry;
write("registry", index);
console.log(`Registro publicado: ${Object.keys(components).length} items + tema en public/r/`);

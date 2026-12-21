// Fails if an item does not compile with only the files its install command
// downloads (theme + the item + its `requires`, transitively): it catches a
// missing `requires` before a user's `curl` install does. Needs the preview
// renderer, so run it after `npm run previews`.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const ROOT = process.cwd();
const REG = path.join(ROOT, "registry");
const RENDERER = path.join(ROOT, "previews", "target", "release", "previews");
const registry = JSON.parse(readFileSync(path.join(REG, "registry.json"), "utf8"));

const installOrder = (name, seen = new Set(), out = []) => {
  if (seen.has(name)) return out;
  seen.add(name);
  if (name !== "theme") for (const dep of registry.components[name].requires) installOrder(dep, seen, out);
  out.push(name);
  return out;
};

const work = mkdtempSync(path.join(tmpdir(), "check-install-"));
const problems = [];
for (const [name, item] of Object.entries(registry.components)) {
  const dir = path.join(work, name);
  const files = [...registry.theme.files, ...installOrder(name).flatMap((n) => (n === "theme" ? [] : registry.components[n].files))];
  for (const rel of files) {
    mkdirSync(path.dirname(path.join(dir, "ui", rel)), { recursive: true });
    cpSync(path.join(REG, rel), path.join(dir, "ui", rel));
  }
  const exported = item.files.flatMap((rel) =>
    [...readFileSync(path.join(REG, rel), "utf8").matchAll(/^export\s+(?:component|global|struct|enum)\s+([\w-]+)/gm)].map((m) => ({ rel, name: m[1] })),
  );
  const imports = item.files.map((rel) => `import { ${exported.filter((e) => e.rel === rel).map((e) => e.name).join(", ")} } from "${rel}";`).join("\n");
  mkdirSync(path.join(dir, "demos"));
  // A visible square: the renderer rejects blank frames.
  writeFileSync(path.join(dir, "demos", "check.slint"), `//! size: 100x100\n${imports}\nexport component Check inherits Rectangle { width: 10px; height: 10px; background: red; }\n`);
  try {
    execFileSync(RENDERER, [path.join(dir, "ui"), path.join(dir, "demos"), path.join(dir, "out")], { stdio: "pipe" });
  } catch (e) {
    problems.push(`${name}:\n${e.stderr.toString().trim()}`);
  }
}
rmSync(work, { recursive: true, force: true });

if (problems.length) {
  console.error(`Items que no compilan solo con lo que instala su comando:\n${problems.join("\n\n")}`);
  process.exit(1);
}
console.log(`Instalación OK: los ${Object.keys(registry.components).length} items compilan solo con sus dependencias declaradas.`);

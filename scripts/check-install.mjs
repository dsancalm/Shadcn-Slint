// Fails if an item does not compile with only the files its install command
// downloads (theme + the item + its `requires`, transitively): it catches a
// missing `requires` before a user's `curl` install does. Needs the preview
// renderer, so run it after `npm run previews`.
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { items, installPaths } from "../src/lib/registry.mjs";

const ROOT = process.cwd();
const REG = path.join(ROOT, "registry");
const RENDERER = path.join(ROOT, "previews", "target", "release", "previews");

const work = mkdtempSync(path.join(tmpdir(), "check-install-"));
const problems = [];
for (const { name, usage } of items) {
  const dir = path.join(work, name);
  for (const rel of installPaths(name)) {
    mkdirSync(path.dirname(path.join(dir, "ui", rel)), { recursive: true });
    cpSync(path.join(REG, rel), path.join(dir, "ui", rel));
  }
  // The «Uso» import the item's page teaches, so what the user copies is what compiles.
  if (!usage) {
    problems.push(`${name}: su página no enseña ningún import de uso`);
    continue;
  }
  mkdirSync(path.join(dir, "demos"));
  // A visible square: the renderer rejects blank frames.
  writeFileSync(path.join(dir, "demos", "check.slint"), `//! size: 100x100\n${usage}\nexport component Check inherits Rectangle { width: 10px; height: 10px; background: red; }\n`);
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
console.log(`Instalación OK: los ${items.length} items compilan solo con sus dependencias declaradas.`);

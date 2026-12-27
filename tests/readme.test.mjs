// Both READMEs teach the Button install by hand: they must keep downloading every file Button needs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { curlInstall } from "../src/lib/install.mjs";
import { installPaths } from "../src/lib/registry.mjs";

for (const readme of ["README.md", "README.es.md"]) {
  test(`el comando de instalación de ${readme} es el de la ficha de Button`, () => {
    assert.ok(readFileSync(readme, "utf8").includes(curlInstall(installPaths("button"))));
  });
}

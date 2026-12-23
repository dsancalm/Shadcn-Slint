// The README teaches the Button install by hand: it must keep downloading every file Button needs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { curlInstall } from "../src/lib/install.mjs";
import { installPaths } from "../src/lib/registry.mjs";

test("el comando de instalación del README es el de la ficha de Button", () => {
  assert.ok(readFileSync("README.md", "utf8").includes(curlInstall(installPaths("button"))));
});

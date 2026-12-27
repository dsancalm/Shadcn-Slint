// La versión le dice a quien ya copió los componentes si actualizar le va a romper algo.
// Si se calcula mal, un cambio incompatible sale como un arreglo. Se ejecuta con npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextVersion, releaseNotes, titlesFrom } from "../src/lib/release.mjs";

test("el título del PR se encuentra tanto si se fusiona con merge como con squash", () => {
  const log = [
    "Merge pull request #16 from dsancalm/rama\x1ffeat: Slider con rango\n\nMás texto\x1e",
    "fix: foco de Input (#17)\x1fDetalle\x1e",
    "Cambio directo en main\x1f\x1e",
  ].join("\n");
  assert.deepEqual(titlesFrom(log), ["feat: Slider con rango (#16)", "fix: foco de Input (#17)", "Cambio directo en main"]);
});

test("la versión sube según el cambio más grande que llega a quien copia", () => {
  assert.equal(nextVersion(undefined, ["fix: x"]), "v0.1.0");
  assert.equal(nextVersion("v1.2.3", ["fix: x", "docs: y"]), "v1.2.4");
  assert.equal(nextVersion("v1.2.3", ["fix: x", "feat: y"]), "v1.3.0");
  assert.equal(nextVersion("v1.2.3", ["feat: x", "refactor(button)!: y"]), "v2.0.0");
});

test("un cambio que no es feat, fix ni ! no publica: espera a la siguiente versión", () => {
  for (const title of ["docs: x", "refactor: x", "test: x", "ci: x", "chore: x", "perf: x", "Tema: color de tema"]) {
    assert.equal(nextVersion("v1.2.3", [title]), undefined, title);
  }
  assert.equal(nextVersion("v1.2.3", []), undefined);
});

test("el ! avisa de que rompe con cualquier tipo, también con los que no usa el repo", () => {
  for (const title of ["perf!: x", "Feat!: x", "revert(table)!: x"]) assert.equal(nextVersion("v1.2.3", [title]), "v2.0.0", title);
});

test("en 0.x un cambio que rompe no salta a 1.0.0: eso lo decide una persona", () => {
  assert.equal(nextVersion("v0.4.1", ["fix!: x"]), "v0.5.0");
});

test("las notas ponen primero lo que rompe y no pierden ningún PR, tenga tipo o no", () => {
  const notes = releaseNotes({
    last: "v0.1.0",
    version: "v0.2.0",
    titles: ["fix: foco de Input (#17)", "Tema: color de tema (#11)", "feat!: Button sin label (#18)"],
    slintVersion: ">=1.19",
  });
  assert.match(notes, /## Cambios que rompen\n\n- Button sin label \(#18\)\n\n## Arreglos\n\n- foco de Input \(#17\)\n\n## Otros cambios\n\n- Tema: color de tema \(#11\)\n/);
  assert.match(notes, /compare\/v0\.1\.0\.\.\.v0\.2\.0/);
});

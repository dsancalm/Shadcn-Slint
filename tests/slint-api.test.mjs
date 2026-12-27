// La tabla «API» de cada página sale de este parser. Si se rompe, la web enseña
// «Sin propiedades públicas» sin que falle el build. Se ejecuta con npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { byName } from "../src/lib/registry.mjs";

const component = (item, name) => byName[item].api.components.find((c) => c.name === name);

test("Button documenta las propiedades y el callback con los que se usa", () => {
  const button = component("button", "Button");
  assert.deepEqual(button.properties.filter((p) => ["variant", "size"].includes(p.name)).map((p) => [p.name, p.dir, p.type]), [
    ["variant", "in", "ButtonVariant"],
    ["size", "in", "ButtonSize"],
  ]);
  assert.ok(button.callbacks.some((c) => c.name === "clicked"));
  // Las propiedades privadas (sin in/out) no son API.
  assert.ok(!button.properties.some((p) => p.name === "icon-only"));
});

test("los enums traen sus valores, que son los que el usuario escribe (ButtonVariant.outline)", () => {
  const variant = byName.button.api.enums.find((e) => e.name === "ButtonVariant");
  assert.deepEqual(variant.values, ["default", "destructive", "outline", "secondary", "ghost", "link"]);
});

test("Toast enseña la API real de su Toaster (heredada de Sonner) y los tipos con el nombre que exporta", () => {
  // toast.slint re-exporta y hereda: sin resolverlo, su página queda vacía.
  const toaster = component("toast", "Toaster");
  const sonner = component("sonner", "Toaster");
  assert.deepEqual(toaster.properties.map((p) => p.name), sonner.properties.map((p) => p.name));
  // Más `action`, que toast conserva para quien ya lo usaba.
  assert.deepEqual(toaster.callbacks.map((c) => c.name), ["action", ...sonner.callbacks.map((c) => c.name)]);
  // Quien importa de toast.slint ve ToastData, no SonnerToast.
  assert.equal(toaster.properties.find((p) => p.name === "toasts").type, "[ToastData]");
  const data = byName.toast.api.structs.find((s) => s.name === "ToastData");
  assert.deepEqual(data.fields.find((f) => f.name === "type"), { name: "type", type: "ToastType" });
  assert.deepEqual(byName.toast.api.enums.map((e) => e.name), ["ToastType", "ToasterPosition"]);
  // «Uso» importa todo lo que exporta el fichero; check-install compila esa línea.
  assert.equal(byName.toast.usage, `import { Toaster, ToastType, ToasterPosition, ToastData } from "components/toast.slint";`);
});

test("un componente que hereda de otro del registro documenta también la API heredada", () => {
  // QuestionnaireInput inherits Input: quien lo usa escribe text, placeholder y edited.
  const input = component("questionnaire", "QuestionnaireInput");
  assert.equal(input.inherits, "Input");
  for (const name of ["text", "placeholder", "invalid"]) assert.ok(input.properties.some((p) => p.name === name), name);
  assert.ok(input.callbacks.some((c) => c.name === "edited"));
});

test("en la API heredada, el valor por defecto es el que fija la subclase", () => {
  // AttachmentAction es un Button ghost de solo icono: la tabla no puede decir «default».
  const action = component("attachment", "AttachmentAction");
  assert.equal(action.properties.find((p) => p.name === "variant").default, "ButtonVariant.ghost");
  // Toast despliega la lista por defecto, a diferencia de Sonner.
  assert.equal(component("toast", "Toaster").properties.find((p) => p.name === "expand").default, "true");
});

test("un global documenta sus funciones públicas, que es lo único que tiene (CalendarMath)", () => {
  const names = component("calendar", "CalendarMath").functions.map((f) => f.name);
  assert.ok(names.includes("add-days") && names.includes("iso-week"), names.join());
});

// Página /playground/: editor, compilación con el intérprete de Slint en WASM y vista.
import { APP, entryFor, registryUrl, visibleDiagnostics, encodeShare, decodeShare } from "./playground-core.js";

const DEBOUNCE_MS = 400;

export async function createPlayground(root) {
  const $ = (id) => document.getElementById(id);
  const examples = JSON.parse($("pg-examples").textContent);
  const source = $("pg-source");
  const lines = $("pg-lines");
  const select = $("pg-example");
  const baseColor = $("pg-base");
  const stage = $("pg-stage");
  const placeholder = $("pg-placeholder");
  const status = $("pg-status");
  const list = $("pg-diagnostics");
  const base = root.dataset.base;

  const setStatus = (text, state = "") => {
    status.textContent = text;
    status.dataset.state = state;
  };
  const updateLines = () => {
    lines.textContent = Array.from({ length: source.value.split("\n").length }, (_, i) => i + 1).join("\n");
  };
  source.addEventListener("scroll", () => (lines.scrollTop = source.scrollTop));

  // Código inicial: enlace compartido, ?demo=<nombre> o el primer ejemplo.
  const byName = Object.fromEntries(examples.map((e) => [e.name, e]));
  const params = new URLSearchParams(location.search);
  let selected = byName[params.get("demo")] ?? byName.button ?? examples[0];
  select.value = selected.name;
  source.value = selected.code;
  const shared = new URLSearchParams(location.hash.slice(1)).get("code");
  if (shared) {
    try {
      source.value = await decodeShare(shared);
    } catch {
      setStatus("El enlace compartido no es válido; se muestra el ejemplo.", "error");
    }
  }
  updateLines();

  let engine;
  try {
    engine = await import(/* @vite-ignore */ root.dataset.engine);
    await engine.default();
  } catch (e) {
    console.error(e);
    placeholder.textContent = "No se ha podido cargar el motor de Slint. Si estás en local, genera el WASM con «npm run playground».";
    setStatus("Sin motor de Slint.", "error");
    return;
  }

  // Ficheros del registro: se piden una vez y se guardan.
  const cache = new Map();
  const loadFile = (file) => {
    if (file === APP) return Promise.resolve(source.value);
    const href = registryUrl(file, base);
    if (!href) return Promise.resolve(null);
    if (!cache.has(href)) cache.set(href, fetch(href).then((r) => (r.ok ? r.text() : null)));
    return cache.get(href);
  };

  const theme = () => engine.set_theme(document.documentElement.classList.contains("dark") ? "dark" : "light", baseColor.value);
  const fit = () => engine.resize(stage.clientWidth, stage.clientHeight);

  let canvasId = 0;
  let running = false;
  let rerunPending = false;
  let broken = false;

  async function run() {
    if (broken) return;
    if (running) return void (rerunPending = true);
    running = true;
    const started = performance.now();
    setStatus("Compilando…");
    try {
      const entry = entryFor(source.value);
      if (!entry) {
        placeholder.textContent = "Corrige los errores para ver el resultado.";
        showDiagnostics([{ level: "error", message: "Exporta un componente: export component Demo { … }", file: APP, line: 1, column: 1 }]);
        return;
      }
      // Cada render pinta en un canvas nuevo; el anterior se quita si todo va bien.
      const old = stage.querySelector("canvas");
      const canvas = document.createElement("canvas");
      canvas.id = `pg-canvas-${++canvasId}`;
      stage.append(canvas);
      let diagnostics;
      try {
        diagnostics = await engine.render(entry.source, entry.path, loadFile, canvas.id);
      } catch (e) {
        canvas.remove();
        throw e;
      }
      showDiagnostics(diagnostics, started);
      if (diagnostics.some((d) => d.level === "error")) {
        canvas.remove();
        // Se sigue viendo el último resultado bueno; si no lo hay, se explica por qué.
        placeholder.textContent = "Corrige los errores para ver el resultado.";
      } else {
        old?.remove();
        placeholder.hidden = true;
        fit();
        if (!theme()) setStatus(`${status.textContent} · Para que siga el tema de la web, añade export { Theme } a tu ventana.`);
      }
    } catch (e) {
      console.error(e);
      // Un pánico de Rust deja el módulo WASM inservible.
      broken = e instanceof WebAssembly.RuntimeError;
      setStatus(broken ? "El motor de Slint se ha detenido. Recarga la página." : String(e), "error");
    } finally {
      running = false;
      if (rerunPending) {
        rerunPending = false;
        run();
      }
    }
  }

  function showDiagnostics(all, started) {
    const shown = visibleDiagnostics(all);
    const errors = shown.filter((d) => d.level === "error").length;
    list.replaceChildren(
      ...shown.map((d) => {
        const li = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.className = d.level;
        button.append(`${d.message} `);
        if (d.file) {
          const where = document.createElement("code");
          where.textContent = `${d.file}:${d.line}:${d.column}`;
          button.append(where);
        }
        if (d.file === "app.slint") button.addEventListener("click", () => goTo(d.line, d.column));
        li.append(button);
        return li;
      }),
    );
    if (errors) setStatus(errors === 1 ? "1 error" : `${errors} errores`, "error");
    else setStatus(`Listo en ${Math.round(performance.now() - started)} ms`);
  }

  function goTo(line, column) {
    const offset = source.value.split("\n").slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0) + Math.max(column - 1, 0);
    source.focus();
    source.setSelectionRange(offset, offset);
  }

  // Editor: se ejecuta al dejar de escribir; Tab sangra salvo justo después de Esc.
  let timer;
  let escaped = false;
  source.addEventListener("input", () => {
    updateLines();
    clearTimeout(timer);
    timer = setTimeout(run, DEBOUNCE_MS);
  });
  source.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return void (escaped = true);
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      clearTimeout(timer);
      return void run();
    }
    if (e.key === "Tab" && !escaped && !e.shiftKey) {
      e.preventDefault();
      document.execCommand("insertText", false, "    ");
    }
    escaped = false;
  });

  function load(example) {
    selected = example;
    source.value = example.code;
    history.replaceState(null, "", `?demo=${example.name}`);
    updateLines();
    run();
  }
  select.addEventListener("change", () => load(byName[select.value]));
  $("pg-reset").addEventListener("click", () => load(selected));
  $("pg-share").addEventListener("click", async (e) => {
    const link = `${location.origin}${location.pathname}?demo=${selected.name}#code=${await encodeShare(source.value)}`;
    history.replaceState(null, "", link);
    try {
      await navigator.clipboard.writeText(link);
      e.target.textContent = "Enlace copiado";
    } catch {
      e.target.textContent = "Cópialo de la barra de direcciones";
    }
    setTimeout(() => (e.target.textContent = "Copiar enlace"), 2000);
  });
  baseColor.addEventListener("change", theme);
  new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  new ResizeObserver(fit).observe(stage);

  run();
}

// Página /playground/: editor, compilación con el intérprete de Slint en WASM y vista.
import { APP, entryFor, exampleUrl, registryUrl, visibleDiagnostics, encodeShare, decodeShare } from "./playground-core.js";

const DEBOUNCE_MS = 400;

export async function createPlayground(root) {
  const $ = (id) => document.getElementById(id);
  const examples = JSON.parse($("pg-examples").textContent);
  const source = $("pg-source");
  const lines = $("pg-lines");
  const select = $("pg-example");
  const baseColor = $("pg-base");
  const themeColor = $("pg-theme-color");
  const stage = $("pg-stage");
  const placeholder = $("pg-placeholder");
  const status = $("pg-status");
  const list = $("pg-diagnostics");
  const base = root.dataset.base;
  const chosen = (group) => group.querySelector("input:checked");
  // La leyenda nombra el color marcado. Se escucha ya, sin esperar al motor, por si se elige
  // mientras carga (los radios llevan autocomplete="off" para que volver atrás no los restaure).
  const nameOf = (group) => chosen(group).getAttribute("aria-label");
  for (const group of [baseColor, themeColor]) {
    const show = () => (group.querySelector(".pg-chosen").textContent = nameOf(group));
    show();
    group.addEventListener("change", show);
  }

  const setStatus = (text, state = "") => {
    // Mientras compila no se anuncia nada: solo el resultado.
    status.ariaBusy = String(state === "busy");
    status.dataset.state = state;
    status.textContent = text;
  };
  const updateLines = () => {
    lines.textContent = Array.from({ length: source.value.split("\n").length }, (_, i) => i + 1).join("\n");
  };
  source.addEventListener("scroll", () => (lines.scrollTop = source.scrollTop));

  // Ejemplo de una ficha (?demo=<item>/<slug>): su código está publicado junto al registro.
  async function fetchExample(name) {
    const href = exampleUrl(name, base);
    const res = href && (await fetch(href).catch(() => null));
    return res?.ok ? { name, code: await res.text() } : null;
  }

  // Código inicial: enlace compartido, ?demo=<nombre> o el primer ejemplo.
  const byName = Object.fromEntries(examples.map((e) => [e.name, e]));
  const params = new URLSearchParams(location.search);
  let selected = byName[params.get("demo")] ?? (await fetchExample(params.get("demo"))) ?? byName.button ?? examples[0];
  // Los ejemplos de las fichas no están en la lista: el que se abre se añade arriba.
  if (!byName[selected.name]) {
    byName[selected.name] = selected;
    select.prepend(new Option(selected.name, selected.name));
  }
  select.value = selected.name;
  source.value = selected.code;
  // Aviso que acompaña al estado del primer resultado.
  let notice = "";
  const shared = new URLSearchParams(location.hash.slice(1)).get("code");
  if (shared) {
    try {
      source.value = await decodeShare(shared);
    } catch {
      notice = "El enlace compartido no es válido; se muestra el ejemplo. ";
    }
  }
  updateLines();

  let engine;
  try {
    engine = await import(/* @vite-ignore */ root.dataset.engine);
    await engine.default();
  } catch (e) {
    console.error(e);
    placeholder.textContent = "No se ha podido cargar el motor de Slint. Si trabajas en local, genera el WASM con «npm run playground».";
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

  const theme = () =>
    engine.set_theme(document.documentElement.classList.contains("dark") ? "dark" : "light", chosen(baseColor).value, chosen(themeColor).value);
  const fit = () => engine.resize(stage.clientWidth, stage.clientHeight);
  // Quitar un canvas no libera su contexto WebGL hasta que lo recoge el GC, y el navegador
  // solo admite unos pocos a la vez.
  const discard = (canvas) => {
    (canvas.getContext("webgl2") ?? canvas.getContext("webgl"))?.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };

  let canvasId = 0;
  let running = false;
  let rerunPending = false;
  let broken = false;

  async function run() {
    if (broken) return;
    if (running) return void (rerunPending = true);
    running = true;
    const started = performance.now();
    setStatus("Compilando…", "busy");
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
        diagnostics = await engine.render(entry.source, entry.path, loadFile, canvas.id, entry.component);
      } catch (e) {
        discard(canvas);
        throw e;
      }
      showDiagnostics(diagnostics, started);
      if (diagnostics.some((d) => d.level === "error")) {
        discard(canvas);
        // Se sigue viendo el último resultado bueno; si no lo hay, se explica por qué.
        placeholder.textContent = "Corrige los errores para ver el resultado.";
      } else {
        if (old) discard(old);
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
        // Solo los de app.slint llevan a su línea; los demás son texto.
        const li = document.createElement("li");
        const item = document.createElement(d.file === "app.slint" ? "button" : "span");
        item.className = d.level;
        item.append(`${d.message} `);
        if (d.file) {
          const where = document.createElement("code");
          where.textContent = `${d.file}:${d.line}:${d.column}`;
          item.append(where);
        }
        if (item instanceof HTMLButtonElement) {
          item.type = "button";
          item.addEventListener("click", () => goTo(d.line, d.column));
        }
        li.append(item);
        return li;
      }),
    );
    if (errors) setStatus(notice + (errors === 1 ? "1 error" : `${errors} errores`), "error");
    else setStatus(`${notice}Listo en ${Math.round(performance.now() - started)} ms`);
    notice = "";
  }

  function goTo(line, column) {
    const offset = source.value.split("\n").slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0) + Math.max(column - 1, 0);
    source.focus();
    source.setSelectionRange(offset, offset);
  }

  // El editor se ejecuta al dejar de escribir. Tab sangra, salvo justo después de Esc.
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

  // Vista: el componente se queda las teclas (también Tab), así que Esc y luego Tab sale
  // de ella hacia delante y Esc y Mayús+Tab vuelve al editor.
  let stageEscaped = false;
  stage.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Tab" && stageEscaped) {
        e.preventDefault();
        e.stopPropagation();
        focusOutside(e.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING);
      }
      if (!["Shift", "Control", "Alt", "Meta"].includes(e.key)) stageEscaped = e.key === "Escape";
    },
    true,
  );

  // Siguiente (o anterior) elemento enfocable de la página fuera de la vista.
  function focusOutside(direction) {
    const all = [...document.querySelectorAll("a[href], button, select, textarea, input, summary")]
      .filter((el) => !stage.contains(el) && !el.disabled && el.offsetParent !== null && stage.compareDocumentPosition(el) & direction);
    (direction === Node.DOCUMENT_POSITION_PRECEDING ? all.at(-1) : all[0])?.focus();
  }

  // La rueda desplaza primero el hueco si la demo no cabe; el canvas se la quedaría.
  stage.addEventListener(
    "wheel",
    (e) => {
      // Mayús + rueda vertical desplaza en horizontal, como en el resto de la página.
      const [dx, dy] = e.shiftKey && !e.deltaX ? [e.deltaY, 0] : [e.deltaX, e.deltaY];
      const canX = dx < 0 ? stage.scrollLeft > 0 : dx > 0 && stage.scrollLeft + stage.clientWidth < stage.scrollWidth;
      const canY = dy < 0 ? stage.scrollTop > 0 : dy > 0 && stage.scrollTop + stage.clientHeight < stage.scrollHeight;
      if (!canX && !canY) return;
      e.preventDefault();
      e.stopPropagation();
      stage.scrollBy(dx, dy);
    },
    { capture: true, passive: false },
  );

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
  // Al elegir color se dice qué cambia, salvo si hay errores o se está compilando: eso manda.
  const describe = {
    "pg-base": (name) => `Color base: ${name}. Cambia los grises del tema: texto y superficies, y en modo claro los bordes (el fondo sigue blanco).`,
    "pg-theme-color": (name) => `Color de tema: ${name}. Cambia el color principal (botones, interruptores, elementos destacados), los gráficos y la barra lateral.`,
  };
  for (const group of [baseColor, themeColor]) {
    group.addEventListener("change", () => {
      const applied = theme();
      if (status.dataset.state) return;
      setStatus(applied ? describe[group.id](nameOf(group)) : "Para cambiar el tema, añade export { Theme } a tu ventana.");
    });
  }
  new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  new ResizeObserver(fit).observe(stage);

  run();
}

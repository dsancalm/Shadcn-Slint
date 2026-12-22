// Extracts the public API of a .slint file: exported enums, structs and
// components with their `in`/`out`/`in-out` properties and callbacks.
// Comments directly above a declaration (or trailing on the same line) become
// its description. Plain regex scan: registry files follow a regular layout.
// With `load(importPath)` (the source of a file this one imports), re-exports
// (`export { A as B } from "x.slint";`) get the API they stand for, and a subclass
// of an imported component (`export component X inherits Y`) adds Y's API to its own.

// `A as B, C` -> [{ name: "A", alias: "B" }, { name: "C", alias: "C" }]
const names = (list) => list.split(",").map((s) => s.trim()).filter(Boolean).map((s) => {
  const [name, alias = name] = s.split(/\s+as\s+/);
  return { name, alias };
});

export function parseSlintApi(source, load) {
  const lines = source.split("\n");
  const enums = [];
  const structs = [];
  const components = [];
  let current = null;
  let depth = 0;
  let pendingDoc = [];
  const imports = {}; // local name -> { from, name }
  const reexports = []; // { from, name, alias }
  const bindings = new Map(); // component -> { property: value it sets }, for inherited defaults

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();

    if (depth === 0) {
      const im = line.match(/^(import|export)\s*\{([^}]*)\}\s*from\s*"([^"]+)"/);
      if (im) {
        for (const n of names(im[2])) {
          if (im[1] === "import") imports[n.alias] = { from: im[3], name: n.name };
          else reexports.push({ from: im[3], ...n });
        }
      }
      const en = line.match(/^export\s+enum\s+([\w-]+)\s*\{(.*)$/);
      if (en) {
        let body = en[2];
        while (!body.includes("}") && i + 1 < lines.length) body += " " + lines[++i].trim();
        const values = body.slice(0, body.indexOf("}")).split(",").map((v) => v.replace(/\/\/.*$/, "").trim()).filter(Boolean);
        enums.push({ name: en[1], values, doc: pendingDoc.join(" ") });
        pendingDoc = [];
        continue;
      }
      const st = line.match(/^export\s+struct\s+([\w-]+)\s*\{(.*)$/);
      if (st) {
        let body = st[2];
        while (!body.includes("}") && i + 1 < lines.length) body += "\n" + lines[++i];
        const fields = body.slice(0, body.indexOf("}")).split("\n").map((l) => l.replace(/\/\/.*$/, "")).join(" ")
          .split(",").map((f) => f.trim()).filter(Boolean)
          .map((f) => { const [n, ...t] = f.split(":"); return { name: n.trim(), type: t.join(":").trim() }; });
        structs.push({ name: st[1], fields, doc: pendingDoc.join(" ") });
        pendingDoc = [];
        continue;
      }
      const comp = line.match(/^export\s+(?:component|global)\s+([\w-]+)(?:\s+inherits\s+([\w-]+))?/);
      if (comp) {
        current = { name: comp[1], inherits: comp[2] ?? null, doc: pendingDoc.join(" "), properties: [], callbacks: [], functions: [] };
        bindings.set(current, {});
        components.push(current);
        pendingDoc = [];
      }
    } else if (depth === 1 && current) {
      const prop = line.match(/^(in|out|in-out)\s+property\s*<([^>]+(?:>[^>]*>)?)>\s*([\w-]+)\s*(?::\s*(.*?))?\s*(?:<=>\s*(.*?))?\s*;?\s*(?:\/\/\s*(.*))?$/);
      const cb = line.match(/^(?:pure\s+)?callback\s+([\w-]+)\s*(\([^)]*\))?\s*(?:->\s*([\w<>\[\]-]+))?\s*;?\s*(?:\/\/\s*(.*))?$/);
      const fn = line.match(/^(?:pure\s+)?public\s+(?:pure\s+)?function\s+([\w-]+)\s*(\([^)]*\))/);
      // `name: value;` (a binding that spans lines shows as …); `name := Element {` is a child, not a binding
      const bound = line.match(/^([\w-]+)\s*:(?!=)\s*(.*?)\s*(;)?\s*(?:\/\/.*)?$/);
      if (bound) bindings.get(current)[bound[1]] = !bound[3] || bound[2].length > 48 ? "…" : bound[2];
      if (prop) {
        let def = prop[4] ?? (prop[5] ? `<=> ${prop[5]}` : "");
        def = def.replace(/;\s*(\/\/.*)?$/, "").trim();
        if (def.length > 48) def = "…";
        current.properties.push({ dir: prop[1], type: prop[2].trim(), name: prop[3], default: def, doc: [prop[6], ...pendingDoc].filter(Boolean).join(" ") });
      } else if (cb) {
        current.callbacks.push({ name: cb[1], args: cb[2] ?? "()", ret: cb[3] ?? null, doc: [cb[4], ...pendingDoc].filter(Boolean).join(" ") });
      } else if (fn) {
        current.functions.push({ name: fn[1], args: fn[2], doc: pendingDoc.join(" ") });
      }
    }

    if (line.startsWith("//")) {
      if (depth <= 1) pendingDoc.push(line.replace(/^\/\/+\s?/, ""));
    } else {
      pendingDoc = [];
    }

    const code = raw.replace(/\/\/.*$/, "").replace(/"(?:[^"\\]|\\.)*"/g, "");
    for (const ch of code) {
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) current = null;
      }
    }
  }
  if (load) {
    // The imported file's own imports are relative to it, not to this file.
    const apiOf = (from) => parseSlintApi(load(from), (spec) => load(from.replace(/[^/]*$/, "") + spec));
    // Types re-exported under another name read with that name everywhere.
    const alias = Object.fromEntries(reexports.filter((r) => r.alias !== r.name).map((r) => [r.name, r.alias]));
    const re = new RegExp(`\\b(${Object.keys(alias).join("|")})\\b`, "g");
    const renamed = (x) => (Object.keys(alias).length ? JSON.parse(JSON.stringify(x).replace(re, (m) => alias[m])) : x);
    for (const r of reexports) {
      const api = apiOf(r.from);
      const found = [[api.enums, enums], [api.structs, structs], [api.components, components]]
        .filter(([list, out]) => list.some((x) => x.name === r.name && out.push({ ...renamed(x), name: r.alias })));
      if (!found.length) throw new Error(`export { ${r.name} } from "${r.from}": ${r.name} no está en ese fichero`);
    }
    for (const c of components) {
      const parent = imports[c.inherits];
      // El padre puede venir de un import o estar en el mismo fichero (ContentButton inherits Button).
      const base = parent ? apiOf(parent.from).components.find((x) => x.name === parent.name) : components.find((x) => x.name === c.inherits);
      if (!base) continue;
      const inherited = renamed(base);
      // `import { Toaster as SonnerToaster }`: the page names the original, and its file when it shares the name.
      if (parent) c.inherits = parent.name === c.name ? `${parent.name} (${parent.from})` : parent.name;
      // What the subclass sets is the inherited property's default here.
      const set = bindings.get(c);
      inherited.properties = inherited.properties.map((x) => (x.name in set ? { ...x, default: set[x.name] } : x));
      for (const key of ["properties", "callbacks", "functions"]) {
        const own = new Set(c[key].map((x) => x.name));
        c[key].push(...inherited[key].filter((x) => !own.has(x.name)));
      }
    }
  }
  return { enums, structs, components };
}

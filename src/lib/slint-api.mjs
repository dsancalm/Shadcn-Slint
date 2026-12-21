// Extracts the public API of a .slint file: exported enums, structs and
// components with their `in`/`out`/`in-out` properties and callbacks.
// Comments directly above a declaration (or trailing on the same line) become
// its description. Plain regex scan: slintcn files follow a regular layout.

export function parseSlintApi(source) {
  const lines = source.split("\n");
  const enums = [];
  const structs = [];
  const components = [];
  let current = null;
  let depth = 0;
  let pendingDoc = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();

    if (depth === 0) {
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
        components.push(current);
        pendingDoc = [];
      }
    } else if (depth === 1 && current) {
      const prop = line.match(/^(in|out|in-out)\s+property\s*<([^>]+(?:>[^>]*>)?)>\s*([\w-]+)\s*(?::\s*(.*?))?\s*(?:<=>\s*(.*?))?\s*;?\s*(?:\/\/\s*(.*))?$/);
      const cb = line.match(/^(?:pure\s+)?callback\s+([\w-]+)\s*(\([^)]*\))?\s*(?:->\s*([\w<>\[\]-]+))?\s*;?\s*(?:\/\/\s*(.*))?$/);
      const fn = line.match(/^public\s+(?:pure\s+)?function\s+([\w-]+)\s*(\([^)]*\))/);
      if (prop) {
        let def = prop[4] ?? (prop[5] ? `<=> ${prop[5]}` : "");
        def = def.replace(/;\s*(\/\/.*)?$/, "").trim();
        if (def.length > 48 || def.includes("\n")) def = "…";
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
  return { enums, structs, components };
}

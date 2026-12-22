// Post-build: the site for AI agents. Every HTML page in dist/ gets a clean
// Markdown twin at `<page>/index.md` (llmstxt.org convention), plus
// `llms.txt` (index), `llms-full.txt` (every page in one file) and
// `sitemap.xml`. Generated from the built pages, so whatever a person reads,
// an agent reads too, and new pages are covered without touching this file.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { unified } from "unified";
import rehypeParse from "rehype-parse";
import rehypeRemark from "rehype-remark";
import remarkGfm from "remark-gfm";
import remarkStringify from "remark-stringify";
import { select, selectAll } from "hast-util-select";
import { items, componentGroups, blocks, docsPages, itemPath, examplesPath, withExamples, theme } from "../src/lib/registry.mjs";
import { site, base, url } from "../src/lib/url.mjs";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");
const abs = (p = "") => `${site}${url(p)}`;
const mdUrl = (p) => abs(`${p}index.md`);

const pages = readdirSync(DIST, { recursive: true })
  // Redirect stubs (astro.config redirects) are not pages.
  .filter((f) => path.basename(f) === "index.html" && !/<meta http-equiv="refresh"/i.test(readFileSync(path.join(DIST, f), "utf8")))
  .map((f) => path.dirname(f).split(path.sep).join("/").replace(/^\.$/, ""))
  .sort();
// Site path of a page: "" for the home page, "docs/theming/" otherwise.
const sitePath = (rel) => (rel ? `${rel}/` : "");
const pageSet = new Set(pages.map(sitePath));

const text = (node) => (node.type === "text" ? node.value : (node.children ?? []).map(text).join(""));
const cls = (node) => node.properties?.className ?? [];

/** Rewrites the page's main content into plain HTML that maps 1:1 to Markdown. */
function simplify(node) {
  if (!node.children) return;
  node.children = node.children.flatMap((child) => {
    if (child.type !== "element") return [child];
    const p = child.properties;
    // What assistive tech skips (decorative copies, icons) or only works with JS.
    if (p.ariaHidden === "true" || ["button", "script", "style", "svg", "dialog", "nav"].includes(child.tagName)) return [];
    if (cls(child).includes("crumbs") || cls(child).includes("only-light")) return [];
    // Controles que solo funcionan en el navegador (p. ej. el editor del playground).
    if (p.dataLlmsSkip !== undefined) return [];
    if (child.tagName === "img" && !p.alt) return []; // decorative
    // A link named by aria-label (around a decorative image) keeps that name.
    if (child.tagName === "a" && p.ariaLabel) child.children = [{ type: "text", value: p.ariaLabel }];
    // CodeBlock: the raw source lives in <template>; shiki's markup is noise.
    if (cls(child).includes("code")) {
      const template = select("template", child);
      const raw = template ? text(template.content ?? template) : "";
      const title = select(".code-title", child);
      const code = { type: "element", tagName: "code", properties: { className: [`language-${p.dataLang ?? ""}`] }, children: [{ type: "text", value: raw.replace(/\n$/, "") }] };
      const pre = { type: "element", tagName: "pre", properties: {}, children: [code] };
      return title ? [{ type: "element", tagName: "p", properties: {}, children: [{ type: "element", tagName: "code", properties: {}, children: [{ type: "text", value: text(title) }] }] }, pre] : [pre];
    }
    // A row of pills or links reads as a list, not as one run-on line.
    if (cls(child).includes("meta-row")) {
      simplify(child);
      const li = child.children.filter((c) => c.type === "element" && text(c).trim()).map((c) => ({ type: "element", tagName: "li", properties: {}, children: [c] }));
      return li.length ? [{ type: "element", tagName: "ul", properties: {}, children: li }] : [];
    }
    // Tabs: every panel in order, each under its tab's label.
    if (p.dataTabs !== undefined) {
      const labels = Object.fromEntries(selectAll(".tabs-list > button", child).map((b) => [b.properties.dataTab, text(b).trim()]));
      const panels = child.children.filter((c) => c.type === "element" && c.properties.dataPanel !== undefined);
      const out = panels.flatMap((panel) => {
        simplify(panel);
        return [{ type: "element", tagName: "p", properties: {}, children: [{ type: "element", tagName: "strong", properties: {}, children: [{ type: "text", value: labels[panel.properties.dataPanel] }] }] }, ...panel.children];
      });
      return out;
    }
    for (const attr of ["href", "src"]) {
      if (typeof p[attr] === "string" && p[attr].startsWith("/")) p[attr] = `${site}${p[attr]}`;
    }
    // Links between pages lead to the other page's Markdown, so an agent stays in Markdown.
    if (child.tagName === "a" && typeof p.href === "string") {
      const link = new URL(p.href, site);
      const target = link.origin === site && link.pathname.startsWith(`${base}/`) && link.pathname.endsWith("/") ? link.pathname.slice(base.length + 1) : null;
      if (target !== null && pageSet.has(target)) p.href = `${site}${base}/${target}index.md${link.hash}`;
    }
    simplify(child);
    return [child];
  });
  // Adjacent inline boxes are laid out apart by CSS; in plain text they need a space.
  const spaced = ["span", "a"];
  node.children = node.children.flatMap((child, i, all) =>
    spaced.includes(child.tagName) && spaced.includes(all[i + 1]?.tagName) ? [child, { type: "text", value: " " }] : [child],
  );
}

const toMarkdown = unified().use(rehypeRemark).use(remarkGfm).use(remarkStringify, { bullet: "-", fences: true, rule: "-" });

const docs = pages.map((rel) => {
  const tree = unified().use(rehypeParse).parse(readFileSync(path.join(DIST, rel, "index.html"), "utf8"));
  const title = text(select("title", tree)).trim();
  const description = select('meta[name="description"]', tree)?.properties.content ?? "";
  const main = select("main", tree) ?? select("body", tree);
  simplify(main);
  const body = toMarkdown.stringify(toMarkdown.runSync(main)).trim();
  return { rel, path: sitePath(rel), title, description, markdown: `${body}\n` };
});
const docByPath = Object.fromEntries(docs.map((d) => [d.path, d]));

const problems = [];
for (const d of docs) {
  writeFileSync(path.join(DIST, d.rel, "index.md"), d.markdown);
  if (!/^# /m.test(d.markdown)) problems.push(`${d.path || "/"}: su Markdown no tiene título (h1)`);
}
// An agent must be able to install from the Markdown alone: full source in it.
for (const item of items) {
  const md = docByPath[itemPath(item)]?.markdown ?? "";
  for (const f of item.files) if (!md.includes(f.content.trim())) problems.push(`${item.name}: su Markdown no incluye ${f.path}`);
  for (const { name } of [item, ...item.examples]) for (const mode of ["dark", "light"]) {
    if (!existsSync(path.join(DIST, "previews", `${name}-${mode}.png`))) problems.push(`${name}: sin preview ${mode} (npm run previews)`);
  }
}
for (const f of theme.files) {
  if (!docByPath["docs/theming/"]?.markdown.includes(f.content.trim())) problems.push(`docs/theming/: su Markdown no incluye ${f.path}`);
}

// llms.txt — https://llmstxt.org: H1, summary, then H2 sections of links.
const home = docByPath[""];
const siteName = home.title;
const link = (p, label, note) => `- [${label}](${mdUrl(p)})${note ? `: ${note}` : ""}`;
const listed = new Set();
const section = (heading, entries) => {
  entries.forEach((e) => listed.add(e.path));
  return [`## ${heading}`, "", ...entries.map((e) => link(e.path, e.label, e.note)), ""];
};
const machineFiles = [
  ["llms-full.txt", "Toda la documentación en un único fichero Markdown, sin las páginas de ejemplos"],
  ["sitemap.xml", "Mapa del sitio"],
  ["r/registry.json", "Índice del registro (JSON)"],
];
if (!existsSync(path.join(DIST, "r/registry.json"))) problems.push("llms.txt enlaza a r/registry.json, que no está en dist/");
// Pages without their own description repeat the site's: no note then.
const entry = (p, label) => ({ path: p, label, note: docByPath[p]?.description === home.description ? "" : docByPath[p]?.description });

const llms = [
  `# ${siteName}`,
  "",
  `> ${home.description}`,
  "",
  `Cada página de ${abs()} tiene una versión en Markdown en la misma URL terminada en \`index.md\` (los enlaces de abajo ya apuntan a ella). La página de cada componente o bloque incluye su código fuente completo, sus dependencias y su API. Para instalar sin herramientas, cada fichero \`.slint\` se descarga tal cual de \`${abs("r/files/<ruta>")}\` y se copia en \`ui/<ruta>\` del proyecto; el item de cada componente, con sus dependencias y su código (formato de item de registro de shadcn), está en \`${abs("r/<nombre>.json")}\`.`,
  "",
  ...section("Docs", docsPages.map((p) => entry(p.path, p.label))),
  ...componentGroups.flatMap((g) => section(`Componentes: ${g.label}`, g.items.map((i) => entry(itemPath(i), i.title)))),
  ...section("Bloques", blocks.map((b) => entry(itemPath(b), b.title))),
  ...section("Ejemplos por componente", withExamples.map((i) => entry(examplesPath(i), i.title))),
];
const rest = docs.filter((d) => d.path && !listed.has(d.path));
if (rest.length) llms.push(...section("Otras páginas", rest.map((d) => entry(d.path, d.title.replace(` · ${siteName}`, "")))));
llms.push("## Ficheros para máquinas", "", ...machineFiles.map(([f, label]) => `- [${label}](${abs(f)})`), "");
for (const p of listed) if (!docByPath[p]) problems.push(`llms.txt enlaza a una página que no existe: ${p}`);
writeFileSync(path.join(DIST, "llms.txt"), llms.join("\n"));

// llms-full.txt: the home page first, then the same order as llms.txt. The examples
// would double its size, so they stay in their own pages.
const examplePages = new Set(withExamples.map(examplesPath));
const order = ["", ...listed, ...rest.map((d) => d.path)].filter((p, i, a) => docByPath[p] && !examplePages.has(p) && a.indexOf(p) === i);
writeFileSync(
  path.join(DIST, "llms-full.txt"),
  order.map((p) => `<!-- Fuente: ${abs(p)} -->\n\n${docByPath[p].markdown}`).join("\n---\n\n"),
);

writeFileSync(
  path.join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${docs.map((d) => `  <url><loc>${abs(d.path)}</loc></url>`).join("\n")}\n</urlset>\n`,
);

if (problems.length) {
  console.error(`Versión para IA incompleta (${problems.length}):\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`Versión para IA: ${docs.length} páginas en Markdown, llms.txt, llms-full.txt y sitemap.xml.`);

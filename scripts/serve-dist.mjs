// Serves dist/ locally under the site's base path, as GitHub Pages does (its
// 404.html for anything missing), for the checks that open the built site in a browser.
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { base } from "../src/lib/url.mjs";

const DIST = path.join(process.cwd(), "dist");
const BASE = `${base}/`;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff",
  ".wasm": "application/wasm", ".md": "text/markdown; charset=utf-8", ".slint": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8", ".xml": "application/xml",
};

export async function serveDist() {
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    let file = pathname.startsWith(BASE) ? path.join(DIST, decodeURIComponent(pathname.slice(BASE.length))) : null;
    if (file && !file.startsWith(DIST)) file = null;
    if (file && existsSync(file) && statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!file || !existsSync(file)) {
      res.writeHead(404, { "content-type": TYPES[".html"] });
      return res.end(readFileSync(path.join(DIST, "404.html")));
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

import { defineConfig } from "astro/config";
import { site, base } from "./src/lib/url.mjs";

export default defineConfig({
  site,
  base,
  trailingSlash: "always",
  // npm packages bundled into the browser's JavaScript, for scripts/build-notices.mjs.
  vite: { build: { license: { fileName: ".vite/license.json" } } },
  // Pages renamed when the registry became our own (destinations need the base).
  redirects: {
    "/docs/cli/": `${base}/docs/registry/`,
    "/docs/components/lucide-paths/": `${base}/docs/components/icon-paths/`,
  },
});

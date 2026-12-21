import { defineConfig } from "astro/config";

// Project site on GitHub Pages: https://dsancalm.github.io/Shadcn-Slint/
const base = "/Shadcn-Slint";

export default defineConfig({
  site: "https://dsancalm.github.io",
  base,
  trailingSlash: "always",
  // Pages renamed when the registry became our own (destinations need the base).
  redirects: {
    "/docs/cli/": `${base}/docs/registry/`,
    "/docs/components/lucide-paths/": `${base}/docs/components/icon-paths/`,
  },
});

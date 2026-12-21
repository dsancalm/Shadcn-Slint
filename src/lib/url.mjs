/** The project's source repository. */
export const repo = "https://github.com/dsancalm/Shadcn-Slint";

// Project site on GitHub Pages: https://dsancalm.github.io/Shadcn-Slint/
// Plain constants (no import.meta.env) so astro.config.mjs and the Node scripts share them.
export const site = "https://dsancalm.github.io";
export const base = "/Shadcn-Slint";

/** Prefixes a site path with the base (GitHub Pages sub-path). */
export function url(path = "") {
  const clean = path.replace(/^\//, "");
  return `${base}/${clean}`;
}

/** Absolute URL of the deployed site, for commands users copy. */
export function absoluteUrl(path = "") {
  return new URL(url(path), site).href;
}

/** Prefixes a site path with the configured base (GitHub Pages sub-path). */
export function url(path = "") {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const clean = path.replace(/^\//, "");
  return `${base}/${clean}`;
}

/** Absolute URL of the deployed site, for commands users copy. */
export function absoluteUrl(path = "") {
  return new URL(url(path), import.meta.env.SITE).href;
}

/** Repositorio del proyecto en GitHub. */
export const repoUrl = "https://github.com/dsancalm/Shadcn-Slint";

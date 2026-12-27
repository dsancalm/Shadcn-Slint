# Arquitectura

Todo sale de `registry/`: la web, las previews y los ficheros descargables se generan a partir de esa carpeta. Los comandos están en [DESARROLLO.md](DESARROLLO.md).

## Dónde está cada pieza

| Pieza | Dónde |
|---|---|
| Componentes, bloques y tema (fuente única) | `registry/` (índice en `registry/registry.json`) |
| Reglas para escribir componentes | [CONVENCIONES.md](CONVENCIONES.md) |
| Decisiones de diseño | [adr/](adr), glosario en [CONTEXT.md](../CONTEXT.md) |
| Demos de cada item (lo que se ve en «Vista previa» y «Código») | `previews/demos/<nombre>.slint` |
| Ejemplos de cada componente (página «Ejemplos») | `previews/demos/<nombre>/<slug>.slint` |
| Renderizador de previews (Rust + `slint-interpreter` + software renderer) | `previews/src/main.rs` |
| Datos de la web (lee `registry/`) | `src/lib/registry.mjs` |
| Web (Astro, resaltado con Shiki y gramática Slint propia) | `src/` |
| Registro descargable (`/r/files/…`, `/r/<nombre>.json`, `/r/registry.json`) | `scripts/build-registry.mjs` |
| Comprobación de que cada item compila solo con lo que instala su comando | `scripts/check-install.mjs` (`npm run check-install`, tras las previews) |
| Versión para IA: `<página>/index.md` de cada página, `llms.txt`, `llms-full.txt` y `sitemap.xml` (sale de las páginas ya construidas); falla si a un item le falta su código o sus previews | `scripts/build-llms.mjs` (parte de `npm run build`) |
| Comprobación de accesibilidad WCAG 2.2 AA con axe-core en tema claro y oscuro | `scripts/check-a11y.mjs` (`npm run check-a11y`, tras el build) |
| Playground: intérprete de Slint compilado a WebAssembly (crate propia) | `playground/src/lib.rs`; explicado en [PLAYGROUND.md](PLAYGROUND.md) |
| Playground: página, editor y lógica (`npm test` prueba la lógica) | `src/pages/playground/`, `src/scripts/playground*.js` |
| Avisos de terceros, sacados de `package-lock.json`, del JavaScript que empaqueta Vite y de `playground/Cargo.lock` | `scripts/build-notices.mjs` (`npm run notices`, tras el build) |
| Lint de JavaScript y Astro (oxlint) y de Rust (clippy) | `npm run lint` |
| Versión de Rust, la misma en local y en la CI | `rust-toolchain.toml` |
| CI y despliegue a GitHub Pages | `.github/workflows/pages.yml` |
| Actualizaciones automáticas (npm, cargo, Rust, Actions) | `.github/dependabot.yml` |
| Versión, notas y publicación de cada release | `.github/workflows/release.yml`, `scripts/release.mjs` |

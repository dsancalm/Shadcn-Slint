# shadcn-slint

Componentes de interfaz para [Slint](https://slint.dev) al estilo de [shadcn/ui](https://ui.shadcn.com), y su web de documentación. No es una dependencia: copias los ficheros `.slint` en tu proyecto y son tuyos.

**Web:** https://dsancalm.github.io/Shadcn-Slint/

Cada componente y bloque tiene:

- **Vista previa** renderizada con el motor real de Slint (claro y oscuro) y el código de la demo.
- **Instalación** con un comando `curl` que descarga el tema, el componente y sus dependencias, o el código completo para copiarlo a mano.
- **Uso**, **API** (propiedades, callbacks, enums y structs extraídos del código) y **accesibilidad**.

## Licencia

[MIT-0](LICENSE): úsalo, cópialo, modifícalo y redistribúyelo como quieras, sin atribución. Todo el código se escribió desde cero para este repo ([ADR 3](docs/adr/0003-reescritura-en-sala-limpia.md)).

## Cómo funciona

| Pieza | Dónde |
|---|---|
| Componentes, bloques y tema (fuente única) | `registry/` (índice en `registry/registry.json`) |
| Reglas para escribir componentes | `docs/CONVENCIONES.md` |
| Decisiones de diseño | `docs/adr/`, glosario en `CONTEXT.md` |
| Demos de cada item (lo que se ve en «Vista previa» y «Código») | `previews/demos/<nombre>.slint` |
| Renderizador de previews (Rust + `slint-interpreter` + software renderer) | `previews/src/main.rs` |
| Datos de la web (lee `registry/`) | `src/lib/registry.mjs` |
| Web (Astro, resaltado con Shiki y gramática Slint propia) | `src/` |
| Registro descargable (`/r/files/…`, `/r/<nombre>.json`, `/r/registry.json`) | `scripts/build-registry.mjs` |
| Comprobación de que la web cubre todo el registro | `scripts/check-coverage.mjs` |
| Comprobación de que cada item compila solo con lo que instala su comando | `scripts/check-install.mjs` (`npm run check-install`, tras las previews) |
| Versión para IA: `<página>/index.md` de cada página, `llms.txt`, `llms-full.txt` y `sitemap.xml` (sale de las páginas ya construidas) | `scripts/build-llms.mjs` (parte de `npm run build`) |
| Comprobación de accesibilidad WCAG 2.2 AA con axe-core en tema claro y oscuro | `scripts/check-a11y.mjs` (`npm run check-a11y`, tras el build) |
| Despliegue a GitHub Pages | `.github/workflows/pages.yml` |
| Actualizaciones automáticas (npm, cargo, Actions) | `.github/dependabot.yml` |

### Directivas de las demos

Las primeras líneas `//!` de cada demo controlan la captura y no aparecen en la web:

```slint
//! size: 720x320     tamaño del lienzo en px lógicos
//! top               coloca la demo arriba (deja sitio a un popup)
//! fill              la demo ocupa todo el lienzo (diálogos, sheets)
//! set: open=true    binding aplicado solo en la captura
//! click: 360,42     clic izquierdo (abre popups); también rclick y hover
//! key: Tab          pulsa una tecla (Tab, Enter, Space, Escape, Up, Down, Left, Right, Home, End, PageUp, PageDown o un carácter)
```

## Desarrollo local

Requisitos: Node 22.23+, Rust estable, la fuente Inter y las cabeceras de fontconfig (`fonts-inter libfontconfig1-dev pkg-config` en Debian/Ubuntu).

```bash
npm ci
npm run previews   # renderiza public/previews/*.png (todas las demos)
npm run dev        # http://localhost:4321/Shadcn-Slint/
npm run build      # registro en public/r + web estática y versión para IA en dist/
npx playwright install chromium   # una vez (o CHROMIUM_PATH=<ruta> para usar uno ya instalado)
npm run check-a11y # axe-core sobre todas las páginas de dist/
```

Para renderizar solo algunas demos: `npm run previews -- button card`.

## Publicación

El workflow despliega en cada push a `main` (y se puede lanzar a mano). En los pull requests solo construye, así cualquier cambio comprueba que todas las demos compilan y se renderizan.

Requiere una vez: **Settings → Pages → Source: GitHub Actions**.

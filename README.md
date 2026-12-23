<p><picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.svg">
  <img src=".github/assets/banner-light.svg" alt="shadcn-slint: componentes de Slint que copias y cambias" width="1280">
</picture></p>

<p><picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-animado-dark.svg">
  <img src=".github/assets/logo-animado-light.svg" alt="Logo de shadcn-slint: una S hecha con piezas de interfaz" height="96">
</picture></p>

# shadcn-slint

Componentes de interfaz para [Slint](https://slint.dev) al estilo de [shadcn/ui](https://ui.shadcn.com), y su web de documentación. No se instala como dependencia: copias los ficheros `.slint` en tu proyecto y los cambias como quieras.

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
| Ejemplos de cada componente (página «Ejemplos») | `previews/demos/<nombre>/<slug>.slint` |
| Renderizador de previews (Rust + `slint-interpreter` + software renderer) | `previews/src/main.rs` |
| Datos de la web (lee `registry/`) | `src/lib/registry.mjs` |
| Web (Astro, resaltado con Shiki y gramática Slint propia) | `src/` |
| Registro descargable (`/r/files/…`, `/r/<nombre>.json`, `/r/registry.json`) | `scripts/build-registry.mjs` |
| Comprobación de que cada item compila solo con lo que instala su comando | `scripts/check-install.mjs` (`npm run check-install`, tras las previews) |
| Versión para IA: `<página>/index.md` de cada página, `llms.txt`, `llms-full.txt` y `sitemap.xml` (sale de las páginas ya construidas); falla si a un item le falta su código o sus previews | `scripts/build-llms.mjs` (parte de `npm run build`) |
| Comprobación de accesibilidad WCAG 2.2 AA con axe-core en tema claro y oscuro | `scripts/check-a11y.mjs` (`npm run check-a11y`, tras el build) |
| Playground: intérprete de Slint compilado a WebAssembly (crate propia) | `playground/src/lib.rs` |
| Playground: página, editor y lógica (`npm test` prueba la lógica) | `src/pages/playground/`, `src/scripts/playground*.js` |
| Despliegue a GitHub Pages | `.github/workflows/pages.yml` |
| Actualizaciones automáticas (npm, cargo, Actions) | `.github/dependabot.yml` |
| Versión, notas y borrador de cada release | `.github/workflows/release.yml`, `scripts/release.mjs` |

### Directivas de las demos

Las primeras líneas `//!` de cada demo controlan la captura y no aparecen en la web:

```slint
//! title: Con icono  título del ejemplo en la web (solo en los ejemplos, obligatorio)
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
npm run playground # motor del playground en public/wasm (necesita el target wasm32-unknown-unknown, wasm-bindgen-cli de la misma versión que playground/Cargo.lock y cargo-about)
npm run dev        # http://localhost:4321/Shadcn-Slint/
npm run build      # registro en public/r + web estática y versión para IA en dist/
npx playwright install chromium   # una vez (o CHROMIUM_PATH=<ruta> para usar uno ya instalado)
npm run check-a11y # axe-core sobre todas las páginas de dist/
```

Para renderizar solo algunas demos: `npm run previews -- button card` (o `button/` para todos los ejemplos de Button).

El playground (`/playground/`) compila en el navegador el código del editor con el intérprete de Slint. Envuelve la demo en una ventana con el tema (como el renderizador de previews), resuelve los `import` contra los ficheros crudos del registro publicados en `/r/files/` y respeta las directivas `fill` y `top`. El binario WebAssembly incluye Slint, que se distribuye aquí bajo GPL-3.0: su código es `playground/` más las crates de Slint fijadas en `playground/Cargo.lock`, y `npm run playground` genera con `cargo about` (`playground/about.toml`, `playground/about.hbs`) el aviso `public/wasm/LICENCIAS.html` con el texto de la GPL-3.0 y las licencias de todas las dependencias. `npm run check-playground` abre cada ejemplo en Chromium después del build (en CI también) y falla si alguno no compila. Los límites (un solo fichero, sin código nativo detrás, WebGL, fuente Inter, canvas sin lector de pantalla) están explicados en la propia página.

## Publicación

El workflow despliega en cada push a `main` (y se puede lanzar a mano). En los pull requests solo construye, así cualquier cambio comprueba que todas las demos compilan y se renderizan.

Requiere una vez: **Settings → Pages → Source: GitHub Actions**.

## Releases

Se versionan los `.slint` de `registry/`, que es lo que se copia. Los cambios que solo tocan la web, las demos o la CI no generan release.

Cuando la CI de `main` acaba en verde, `.github/workflows/release.yml` prepara un borrador con la versión, las notas y `shadcn-slint.zip` (la carpeta `ui/` completa y la licencia). Si ya hay un borrador sin publicar, lo pone al día; los retoques hechos a mano en él se pierden. El tag se crea al publicarlo.

La versión sale de los títulos de los PR que tocaron esos ficheros desde la última release. Si fusionas con squash, deja el título del PR como título del commit.

| Título del PR | Versión |
|---|---|
| Con `!`: `feat!: …`, `fix!: …` (rompe lo que ya usaba alguien) | mayor; en 0.x, menor |
| `feat: …` | menor |
| Cualquier otro | parche |

La primera es `v0.1.0`. De 0.x no se pasa sola a `v1.0.0`: cuando la API se dé por estable, un PR quita esa excepción de `nextVersion` en `src/lib/release.mjs` y el siguiente cambio con `!` será la `v1.0.0`.

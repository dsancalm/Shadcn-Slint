# slintcn/ui

Web de documentación, al estilo de [ui.shadcn.com](https://ui.shadcn.com), de todos los componentes del paquete npm [`slintcn`](https://www.npmjs.com/package/slintcn): componentes copy-paste para apps nativas hechas con [Slint](https://slint.dev).

**Web:** https://dsancalm.github.io/Shadcn-Slint/

Cada componente y bloque tiene:

- **Vista previa** renderizada con el motor real de Slint (claro y oscuro) y el código de la demo.
- **Instalación** con npm, cargo, por URL desde el registro de esta web, o manual (código fuente completo con sus dependencias).
- **Uso**, **API** (propiedades, callbacks, enums y structs extraídos del código) y **accesibilidad**.

## Cómo funciona

Todo sale del paquete `slintcn` instalado en `node_modules`: cuando Dependabot sube su versión, el build regenera previews, páginas y registro.

| Pieza | Dónde |
|---|---|
| Datos de componentes (registro, a11y, snippets de uso) | `src/lib/registry.mjs` |
| Demos de cada componente (lo que se ve en «Vista previa» y «Código») | `previews/demos/<nombre>.slint` |
| Renderizador de previews (Rust + `slint-interpreter` + software renderer) | `previews/src/main.rs` |
| Web (Astro, resaltado con Shiki y gramática Slint propia) | `src/` |
| Registro remoto (`slintcn build`) publicado en `/r/` | `scripts/build-registry.mjs` |
| Playground: intérprete de Slint compilado a WebAssembly (crate propia) | `playground/src/lib.rs` |
| Playground: página, editor y lógica (`npm test` prueba la lógica) | `src/pages/playground/`, `src/scripts/playground*.js` |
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
```

## Desarrollo local

Requisitos: Node 22.23+, Rust estable, la fuente Inter y las cabeceras de fontconfig (`fonts-inter libfontconfig1-dev pkg-config` en Debian/Ubuntu).

```bash
npm ci
npm run previews   # renderiza public/previews/*.png (todas las demos)
npm run playground # motor del playground en public/wasm (necesita el target wasm32-unknown-unknown y wasm-bindgen-cli de la misma versión que playground/Cargo.lock)
npm run dev        # http://localhost:4321/Shadcn-Slint/
npm run build      # registro en public/r + web estática en dist/
```

Para renderizar solo algunas demos: `npm run previews -- button card`.

El playground (`/playground/`) compila en el navegador el código del editor con el intérprete de Slint. Envuelve la demo en una ventana con el tema (como el renderizador de previews), resuelve los `import` contra los ficheros crudos del registro publicados en `/r/files/` y respeta las directivas `fill` y `top`. El binario WebAssembly incluye Slint, que se distribuye aquí bajo GPL-3.0: su código es `playground/` más las crates de Slint fijadas en `playground/Cargo.lock`. `npm run check:playground` abre cada ejemplo en Chrome después del build (en CI también) y falla si alguno no compila. Los límites (un solo fichero, sin código nativo detrás, WebGL, fuente Inter, canvas sin lector de pantalla) están explicados en la propia página.

## Publicación

El workflow despliega en cada push a `main` (y se puede lanzar a mano). En los pull requests solo construye, así los PR de Dependabot comprueban que las demos siguen compilando con la nueva versión.

Requiere una vez: **Settings → Pages → Source: GitHub Actions**.

## Créditos y licencia

Los componentes son de Steve Kwon, publicados con licencia MIT en [`slintcn`](https://github.com/zero-sq/slintcn). Esta web es una documentación independiente y no oficial.

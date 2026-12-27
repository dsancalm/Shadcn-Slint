# Desarrollo local

Cómo construir la web y pasar las comprobaciones en tu máquina.

## Requisitos

- Node 22.23 o posterior.
- Rust estable, con clippy y el target `wasm32-unknown-unknown`.
- La fuente Inter y las cabeceras de fontconfig. En Debian y Ubuntu son los paquetes `fonts-inter`, `libfontconfig1-dev` y `pkg-config`.

Para compilar el playground hace falta también `wasm-bindgen-cli`, en la misma versión que fija `playground/Cargo.lock`. Para regenerar los avisos de terceros, `cargo-about` 0.9.3.

## Construir la web

Instala las dependencias, renderiza las previews y compila el motor del playground:

```bash
npm ci
npm run previews
npm run playground
```

Las previews quedan en `public/previews/` y el motor, en `public/wasm/`. La primera vez tardan varios minutos, porque compilan Slint.

Con eso ya puedes abrir la web en http://localhost:4321/Shadcn-Slint/:

```bash
npm run dev
```

Este comando genera en `dist/` la web estática y su versión para IA, y en `public/r/` el registro. Necesita las previews:

```bash
npm run build
```

## Renderizar solo algunas demos

Pasa sus nombres después de `--`. Con una barra al final se renderizan todos los ejemplos de ese componente:

```bash
npm run previews -- button card
npm run previews -- button/
```

## Pasar las comprobaciones

La CI las ejecuta todas en cada pull request. Estas dos no necesitan construir nada antes:

```bash
npm run lint
npm test
```

`npm run check-install` comprueba que cada item compila solo con lo que descarga su comando de instalación. Va después de las previews.

Las dos siguientes abren la web construida en Chromium: `check-a11y` pasa axe-core por todas las páginas y `check-playground` compila cada ejemplo en el playground. Instala el navegador una vez, o indica uno que ya tengas con `CHROMIUM_PATH=<ruta>`:

```bash
npx playwright install chromium
npm run check-a11y
npm run check-playground
```

Si cambias una dependencia que la web distribuye, regenera `THIRD-PARTY-NOTICES.md` después de `npm run build`:

```bash
npm run notices
```

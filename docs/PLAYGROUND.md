# El playground

El playground (`/playground/`) compila en el navegador el código del editor con el intérprete de Slint. Envuelve la demo en una ventana con el tema (como el renderizador de previews), resuelve los `import` contra los ficheros crudos del registro publicados en `/r/files/` y respeta las directivas `fill` y `top`.

El binario WebAssembly incluye Slint, que se distribuye aquí bajo GPL-3.0: su código es `playground/` más las crates de Slint fijadas en `playground/Cargo.lock`. `scripts/strip-slint-logo.mjs` borra del binario el logo «Made with Slint», que tiene otra licencia.

`npm run check-playground` abre cada ejemplo en Chromium después del build (en CI también) y falla si alguno no compila.

Los límites (un solo fichero, sin código nativo detrás, WebGL, fuente Inter, canvas sin lector de pantalla) están explicados en la propia página.

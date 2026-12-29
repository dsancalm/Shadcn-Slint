# Decisiones automatizadas

Este documento recoge las decisiones que la IA toma en modo AFK, es decir, cuando la persona responsable del proyecto le encarga continuar sin consultarle.

## 29-12-2026: la web descarga la fuente nueva de símbolos de Fontsource 6

**Decisión.** Las fuentes Inter y JetBrains Mono se actualizan a Fontsource 6 con los mismos `import` que antes. Se acepta que el navegador descargue un fichero más (`extra`) en las páginas que muestran símbolos como `⌘` o `→`.

**Motivo.** Fontsource 6 reparte los caracteres de otra forma y publica esos símbolos en un fichero propio. Hasta ahora no venían en ninguno de los que cargaba la web, y se dibujaban con una fuente del sistema.

**Impacto.** De las 160 páginas de la web, las fichas de Calendar y Kbd descargan 106 kB más. En los equipos de Apple, todas descargan otros 12 kB por la tecla `⌘` del buscador. La altura y el ancho de las páginas no cambian.

**Alternativa.** Declarar a mano los `@font-face` sin el fichero `extra`. Se evita la descarga, pero hay que mantener esa lista en cada actualización y los símbolos siguen dependiendo de la fuente de cada sistema.

## 29-12-2026: el código de conducta enlaza el Contributor Covenant y no da un contacto privado

**Decisión.** `.github/CODE_OF_CONDUCT.md` adopta el Contributor Covenant 3.0 con un enlace, sin copiar el texto. Los avisos se envían con la opción «Report content» o el formulario de contacto de GitHub, y para pedir la intervención del responsable se le menciona en público.

**Motivo.** El texto completo tiene licencia CC BY-SA 4.0, que obligaría a mantener la atribución y la misma licencia en un repositorio MIT-0. El proyecto no tiene una dirección de contacto pública, y publicar la de su responsable le corresponde a esa persona.

**Impacto.** Los avisos privados llegan al soporte de GitHub y no al responsable del proyecto. GitHub solo permite enviarlos a los administradores del repositorio cuando este pertenece a una organización.

**Alternativa.** Añadir al documento una dirección de correo para recibir los avisos.

## 29-12-2026: la guía de contribución está solo en inglés

**Decisión.** `.github/CONTRIBUTING.md` y `.github/CODE_OF_CONDUCT.md` se escriben solo en inglés. El índice de `docs/` tiene versión en inglés y en castellano, como el README.

**Motivo.** El inglés es el idioma principal del repositorio y GitHub enlaza un único fichero de cada tipo al abrir una issue o un pull request.

**Impacto.** Quien solo lea castellano no tiene traducción de estos dos documentos. Las issues y los pull requests se aceptan en los dos idiomas, y las convenciones siguen en castellano.

**Alternativa.** Añadir `CONTRIBUTING.es.md` y `CODE_OF_CONDUCT.es.md`, y mantener las dos versiones a la vez.

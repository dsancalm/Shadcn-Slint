# Decisiones automatizadas

Este documento recoge las decisiones que la IA toma en modo AFK, es decir, cuando la persona responsable del proyecto le encarga continuar sin consultarle.

## 29-12-2026: la web descarga la fuente nueva de símbolos de Fontsource 6

**Decisión.** Las fuentes Inter y JetBrains Mono se actualizan a Fontsource 6 con los mismos `import` que antes. Se acepta que el navegador descargue un fichero más (`extra`) en las páginas que muestran símbolos como `⌘` o `→`.

**Motivo.** Fontsource 6 reparte los caracteres de otra forma y publica esos símbolos en un fichero propio. Hasta ahora no venían en ninguno de los que cargaba la web, y se dibujaban con una fuente del sistema.

**Impacto.** De las 160 páginas de la web, las fichas de Calendar y Kbd descargan 106 kB más. En los equipos de Apple, todas descargan otros 12 kB por la tecla `⌘` del buscador. La altura y el ancho de las páginas no cambian.

**Alternativa.** Declarar a mano los `@font-face` sin el fichero `extra`. Se evita la descarga, pero hay que mantener esa lista en cada actualización y los símbolos siguen dependiendo de la fuente de cada sistema.

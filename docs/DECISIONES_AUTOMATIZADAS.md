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

## 29-12-2026: el workflow de release se queda como está

**Decisión.** `.github/workflows/release.yml` no se modifica ni se une a `pages.yml`. Se ejecuta cuando la CI de `main` termina en verde.

**Motivo.** Ese workflow ya calcula la versión con los títulos de los PR y publica la pre-release con el tag, las notas y el zip, sin escribir en `main` ni abrir PR. Así se publicaron `v0.1.0` y `v0.1.1`.

**Impacto.** Las reglas de publicación no cambian (ver [Releases](DESARROLLO.md#releases)). Si falla el despliegue de la web, la release espera a que se relance o al siguiente cambio en `main`. En la pestaña Actions aparece una ejecución omitida de «Pre-release» por cada PR.

**Alternativa.** Pasar la release a un job de `pages.yml`. Se quitan las ejecuciones omitidas, pero hay que reescribir y volver a probar un proceso que funciona.

## 29-12-2026: `main` exige los checks `lint` y `build`

**Decisión.** La protección de `main` exige que pasen los jobs `lint` y `build` de `pages.yml`. Está pendiente de que el responsable del repositorio la active.

**Motivo.** El workflow lanza los dos en todos los PR.

**Impacto.** Un PR con alguno de los dos en rojo no se puede fusionar. Si se cambia el nombre de estos jobs o se les pone un filtro de rutas, los PR quedan bloqueados a la espera de un check que no llega.

**Alternativa.** Proteger `main` sin exigir checks.

## 29-12-2026: CodeQL no es obligatorio para fusionar

**Decisión.** La protección de `main` no exige el check de CodeQL.

**Motivo.** CodeQL se configura en los ajustes de GitHub, fuera del repositorio. En el PR 23, de Dependabot, terminó en «neutral» sin ejecutar los tres análisis.

**Impacto.** Sus avisos se ven en el PR, pero no impiden fusionarlo.

**Alternativa.** Exigirlo junto a `lint` y `build`.

## 29-12-2026: `main` se protege con una regla clásica

**Decisión.** La protección de `main` se configura como regla de rama clásica y no como ruleset.

**Motivo.** Un solo formulario cubre todo lo que se pide: cambios solo por PR, checks obligatorios, aplicación también a los administradores, y sin push forzado ni borrado.

**Impacto.** La regla se consulta y se cambia en **Settings → Branches**.

**Alternativa.** Un ruleset con las mismas condiciones.

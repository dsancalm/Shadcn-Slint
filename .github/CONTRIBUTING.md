# Contribuir

Gracias por querer mejorar shadcn-slint. Esta guía explica cómo avisar de un problema y cómo preparar un pull request. Al participar aceptas el [código de conducta](CODE_OF_CONDUCT.md).

## Avisar de un problema o proponer algo

[Abre una issue](https://github.com/dsancalm/Shadcn-Slint/issues), en castellano o en inglés. Si es un fallo, incluye:

- El componente y tu versión de Slint.
- El código mínimo con el que pasa.
- Qué esperabas y qué ocurre. Si es un problema visual, añade una captura.

Si es un fallo de seguridad, no abras una issue: [avisa en privado](https://github.com/dsancalm/Shadcn-Slint/security/advisories/new).

Si quieres añadir un componente o cambiar una API, abre la issue antes de escribir el código. Así se decide si encaja antes de que le dediques tiempo.

## De dónde puede salir el código

Lo que aportas se publica con licencia [MIT-0](../LICENSE), sin autor en los ficheros. Tiene que ser tuyo: no copies código ni iconos de otras librerías, aunque su licencia lo permita. Lee [Origen del código](../docs/CONVENCIONES.md#origen-del-código-sala-limpia) antes de tocar `registry/`, porque también limita qué puedes consultar.

## Preparar el cambio

1. Haz un fork y crea una rama desde `main`.
2. Prepara el entorno con la guía de [desarrollo local](../docs/DESARROLLO.md).
3. Haz el cambio siguiendo las [convenciones](../docs/CONVENCIONES.md). Un componente nuevo necesita su fichero, su entrada en `registry/registry.json` y su demo.
4. Si cambia lo que hace el código de la web o de los scripts, añade o actualiza su test en `tests/`.
5. Si tu cambio deja vieja la documentación, actualízala. `README.md` y `README.en.md` dicen lo mismo y se cambian a la vez.

Para que el código se revise bien:

- Un pull request resuelve una sola cosa. Deja fuera los arreglos que no tengan que ver.
- Usa nombres que digan qué es cada cosa y sigue el estilo del fichero que tocas.
- Comenta el porqué cuando el código no lo deje claro.
- Quita el código que tu cambio deje sin usar.
- Antes de añadir una dependencia, pregunta en la issue.

## Abrir el pull request

Antes de abrirlo, pasa las comprobaciones rápidas:

```bash
npm run lint
npm test
```

Si has tocado un componente o una demo, renderízalo con `npm run previews -- <nombre>` y mira las dos capturas, la clara y la oscura. El resto de [comprobaciones](../docs/DESARROLLO.md#pasar-las-comprobaciones) las hace la CI, que tiene que quedar en verde.

El título es `tipo: resumen`, por ejemplo `fix: el foco vuelve al botón al cerrar Dialog`. Los tipos son `feat`, `fix`, `docs`, `refactor`, `test`, `ci` y `chore`. Si el cambio rompe código que ya usaba alguien, pon `!` detrás del tipo (`feat!: …`). El tipo importa porque de él sale la [versión](../docs/RELEASES.md).

En la descripción explica qué cambia y por qué, y enlaza la issue.

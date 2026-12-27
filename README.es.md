<p><img src=".github/assets/banner.png" alt="shadcn-slint: Slint UI components, shadcn/ui style" width="1344"></p>

# shadcn-slint

[English](README.md) · **Español**

Componentes de interfaz para [Slint](https://slint.dev) al estilo de [shadcn/ui](https://ui.shadcn.com) que copias en tu proyecto y cambias como quieras.

[![CI](https://img.shields.io/github/actions/workflow/status/dsancalm/Shadcn-Slint/pages.yml?branch=main&label=CI)](https://github.com/dsancalm/Shadcn-Slint/actions/workflows/pages.yml)
[![Licencia](https://img.shields.io/github/license/dsancalm/Shadcn-Slint?label=licencia)](LICENSE)

**Web:** https://dsancalm.github.io/Shadcn-Slint/

## Qué resuelve

shadcn/ui está hecho para React. Aquí tienes sus componentes escritos en Slint, con sus nombres y variantes, para usarlos en una aplicación de escritorio o embebida.

Además de los [componentes](https://dsancalm.github.io/Shadcn-Slint/docs/components/), hay [pantallas completas](https://dsancalm.github.io/Shadcn-Slint/docs/blocks/) montadas con ellos (login, precios, ajustes y otras) y un [tema](https://dsancalm.github.io/Shadcn-Slint/docs/theming/) con los tokens de shadcn/ui, modo claro y oscuro, y colores que se eligen con una propiedad.

En la ficha de cada componente está la vista previa, en claro y en oscuro, renderizada con el motor real de Slint, y el código de la demo. También tienes la API (propiedades, callbacks, enums y structs), que sale del propio código, y las notas de accesibilidad sobre el foco, el teclado y el cierre con Escape.

El código de las demos se puede cambiar y probar en el [playground](https://dsancalm.github.io/Shadcn-Slint/playground/).

## Instalación

Necesitas un proyecto con Slint 1.19 o posterior. No hay paquete ni CLI: descargas los ficheros `.slint` en tu carpeta `ui/`. Para Button, desde la raíz del proyecto:

```bash
base=https://dsancalm.github.io/Shadcn-Slint/r/files
for f in theme/palette.slint \
         theme/tokens.slint \
         components/focus-ring.slint \
         components/icon-paths.slint \
         components/icon.slint \
         components/spinner.slint \
         components/button.slint; do
  [ -e "ui/$f" ] || curl -fsSL --create-dirs -o "ui/$f" "$base/$f"
done
```

La [ficha de cada componente](https://dsancalm.github.io/Shadcn-Slint/docs/components/) trae su comando, que descarga también el tema y las dependencias, y el código completo por si prefieres copiarlo a mano.

## Uso

En `ui/app.slint`:

```slint
import { Button, ButtonVariant } from "components/button.slint";
import { Theme } from "theme/tokens.slint";

export component AppWindow inherits Window {
    background: Theme.background;
    default-font-family: Theme.font-sans;

    VerticalLayout {
        padding: 24px;
        alignment: start;
        Button {
            text: "Guardar";
            variant: ButtonVariant.outline;
            clicked => { debug("guardado"); }
        }
    }
}
```

## Documentación

La [web](https://dsancalm.github.io/Shadcn-Slint/docs/) explica cómo instalar y usar los componentes. Para trabajar en este repositorio:

- [Desarrollo](docs/DESARROLLO.md): cómo está montado, desarrollo local, despliegue y releases.
- [Convenciones](docs/CONVENCIONES.md): reglas para escribir componentes, demos y ejemplos.
- [Decisiones de diseño](docs/adr/) y [glosario](CONTEXT.md).

## Ayuda

Si algo falla o tienes una duda, [abre una issue](https://github.com/dsancalm/Shadcn-Slint/issues). Di qué componente es, tu versión de Slint y el código mínimo con el que pasa.

## Contribuir

Se aceptan contribuciones. Antes de abrir un pull request, lee las [convenciones](docs/CONVENCIONES.md) y comprueba el cambio en local como explica [Desarrollo](docs/DESARROLLO.md#desarrollo-local).

## Licencia

[MIT-0](LICENSE): úsalo, cópialo, modifícalo y redistribúyelo como quieras, sin atribución. Los componentes se escribieron desde cero para este repo ([ADR 3](docs/adr/0003-reescritura-en-sala-limpia.md)).

La web sí distribuye cosas de terceros: dos fuentes y el motor del playground, que va con GPL-3.0. Sus licencias están en [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

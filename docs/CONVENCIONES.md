# Convenciones de los componentes

Reglas para escribir o cambiar un componente de `registry/`. El código de referencia es `registry/components/button.slint`.

## Origen del código (sala limpia)

- Todo el código es propio y se publica con licencia MIT-0 (ver `docs/adr/0002-licencia-mit-0.md`).
- **No abras el código de otras librerías de componentes Slint** (incluido el paquete npm que documentaba antes esta web) ni el historial de git de este repo anterior a la reescritura. No copies código de los widgets de Slint (`std-widgets`), que tienen otra licencia.
- Los casos de los ejemplos salen de una lista escrita con nuestras palabras a partir de demos públicas de otras colecciones para React. Quien escribe el ejemplo trabaja desde esa lista y no abre su código.
- Sí puedes consultar: la documentación y el aspecto de [ui.shadcn.com](https://ui.shadcn.com) y su repo (medidas, variantes, comportamiento), las pautas WAI-ARIA y la documentación de Slint.
- Ningún fichero lleva cabecera de licencia ni nombre de autor.

## Estructura

```
registry/
  registry.json            # índice de items (lo lee la web)
  theme/palette.slint      # escalas de color (no lo importes desde componentes)
  theme/tokens.slint       # global Theme
  components/<nombre>.slint
  blocks/<nombre>.slint
previews/demos/<nombre>.slint   # una demo por item, obligatoria
previews/demos/<nombre>/<slug>.slint   # ejemplos del item, los que quieras
```

- Un item = un fichero, con el mismo nombre (kebab-case) que su clave en `registry.json`.
- Imports **relativos**: desde un componente `"../theme/tokens.slint"` y `"button.slint"`; desde un bloque `"../components/card.slint"`. El usuario copia `theme/`, `components/` y `blocks/` dentro de su carpeta `ui/` y los imports siguen funcionando.
- Las demos se escriben como si fueran el `ui/app.slint` del usuario: `import { Button } from "components/button.slint";`.

## Entrada en `registry.json`

```json
"button": {
  "type": "registry:ui",                // registry:ui | registry:lib (interno) | registry:block
  "title": "Button",
  "description": "Una o dos frases en castellano: qué es y qué ofrece.",
  "category": "actions",                // actions, form, layout, display, overlay, feedback, navigation, data, media, typography, hud, internal, block
  "files": ["components/button.slint"],
  "requires": ["theme", "focus-ring", "icon"],   // items que importa directamente
  "a11y": { "focusable": true, "keyboard": ["Enter", "Space"], "focusTrap": false, "escapeDismiss": false }
}
```

`requires` lista solo las importaciones directas (la web resuelve el resto). `a11y` describe el comportamiento real del componente; teclas con su nombre en inglés (`Enter`, `Space`, `Escape`, `Tab`, `Arrow keys`, `Home`, `End`, `PageUp`, `PageDown`, `Backspace`, `text entry`).

## API

- Nombres de shadcn/ui: componentes en PascalCase (`Card`, `CardHeader`, `CardTitle`…), enums `<Componente>Variant` y `<Componente>Size` con los valores de shadcn (`default`, `secondary`, `destructive`, `outline`, `ghost`, `link`; `default`, `sm`, `lg`, `icon`…). Exporta enums y structs desde el mismo fichero que el componente.
- Propiedades: `in` para configuración, `in-out` para estado que el usuario puede controlar (`checked`, `value`, `open`, `current-index`), `out` para estado derivado. Callbacks en pasado o imperativo como en Slint (`clicked`, `toggled(bool)`, `changed(value)`, `selected(index)`, `accepted(text)`).
- Documenta cada propiedad no obvia con `///` (la web la muestra en la tabla de API) y abre el fichero con un comentario `//` de una o dos líneas que diga qué es.
- Textos visibles por defecto en castellano solo en las demos; en los componentes, sin textos fijos salvo los imprescindibles (que serán propiedades).
- Nada de estado global oculto: datos y modelos entran por propiedades (`[string]`, `[struct]`).

## Tema

- Colores, radios, tipografía y duraciones solo desde `Theme` (`Theme.primary`, `Theme.border`, `Theme.radius-md`, `Theme.text-sm`, `Theme.font-medium`, `Theme.duration-fast`). Nada de colores sueltos salvo `transparent`; para tonos usa `.transparentize()` / `.darker()` sobre un token.
- Medidas de shadcn traducidas a px (1 unidad de Tailwind = 4px): `h-9` = 36px, `px-4` = 16px, `rounded-md` = `Theme.radius-md`, `text-sm` = `Theme.text-sm`.
- No fijes `font-family` en los componentes: la aplica la ventana del usuario (`default-font-family: Theme.font-sans`).
  Única excepción: el texto que representa código o datos tabulares de ancho fijo (bloques de código, atajos, cifras alineadas) usa `font-family: Theme.font-mono`.

## Interacción y accesibilidad

- Todo control interactivo tiene: `FocusScope` con `enabled`, anillo con `FocusRing` (solo con foco de teclado), `TouchArea` con `mouse-cursor: pointer`, estado `enabled` que baja la opacidad al 50 %, y `accessible-role`, `accessible-label`, `accessible-enabled` y, si aplica, `accessible-checked`, `accessible-value`, `accessible-action-default`.
- Patrón de foco visible (copia de `button.slint`):

```slint
property <bool> keyboard-focus;
forward-focus: focus;
focus := FocusScope {
    enabled: root.enabled;
    focus-gained(reason) => { if reason != FocusReason.window-activation && reason != FocusReason.popup-activation { root.keyboard-focus = reason == FocusReason.tab-navigation || reason == FocusReason.programmatic; } }
    key-pressed(event) => { /* Enter, Space, flechas… */ reject }
}
FocusRing { active: focus.has-focus && root.keyboard-focus; radius: root.border-radius; }
```

- `FocusRing` va como último hijo de un elemento que **no** sea un layout (ocupa su tamaño). Si el componente raíz es un layout, envuelve el control en un `Rectangle`.
- `forward-focus` deja que quien usa el control lo enfoque con `control.focus()`, y entonces se ve el anillo. Si el control se enfoca a sí mismo al hacer clic, pon `root.keyboard-focus = false;` justo después de `focus.focus();`.
- Al volver a la ventana (`window-activation`) o cerrar un popup (`popup-activation`) el anillo queda como estaba: por eso esos motivos no tocan `keyboard-focus` y no se borra en `focus-lost`.
- Teclado según WAI-ARIA: Enter/Espacio activan, flechas mueven en grupos, Escape cierra superposiciones, Home/End en listas.
- Todo texto que se oiga o se lea es una propiedad, también las descripciones accesibles («page», «today»…).
- Mantener pulsado Enter o Espacio activa una sola vez: `if !event.repeat { root.clicked(); }` y después `return accept;`.
- Popups: `PopupWindow` con `close-policy` adecuada; un diálogo modal atrapa el foco y se cierra con Escape.
- Animaciones con `animate … { duration: Theme.duration-fast; easing: ease-out; }`; nada que dependa de temporizadores para verse bien en una captura estática.

## Iconos

- `Icon { source: IconPaths.check; size: 16px; color: …; }`. Si falta un trazo, añádelo a `registry/components/icon-paths.slint` dibujado por ti en la cuadrícula de 24×24 (no copies paths de Lucide ni de otro set).
- Cada icono nuevo se añade también a la demo `previews/demos/icon-paths.slint` (el catálogo de iconos); el build falla si falta.

## Demos y previews

- `previews/demos/<nombre>.slint` exporta un componente y empieza con directivas `//!` (`size`, `top`, `fill`, `set`, `click`, `rclick`, `hover`, `key`; ver [Directivas](#directivas)). Con `key` puedes comprobar el teclado en una demo de prueba (por ejemplo `//! key: Tab` muestra el anillo de foco).
- Se renderiza con `./previews/target/release/previews registry previews/demos public/previews <nombre>…` (o `npm run previews -- <nombre>`). Revisa **las dos** capturas (`-dark` y `-light`): sin texto cortado, sin solapes, alineación como en shadcn.
- La demo es lo que la web enseña como ejemplo de uso: código limpio, textos en castellano, sin trucos solo para la captura (para eso están las directivas).

### Directivas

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

## Ejemplos

- Cada ejemplo enseña un caso concreto: `previews/demos/<item>/<slug>.slint`, con el slug en castellano, en kebab-case y sin tildes. Salen en `/docs/components/<item>/examples/`.
- La primera línea es `//! title: Icono a la derecha` (de dos a seis palabras, sin punto final) y la segunda, `//! size:` ajustado al contenido. Sin `title` el build falla.
- Es código para copiar: corto, con textos creíbles y sin nada que solo sirva para la captura. Lo que parece interactivo tiene que funcionar.
- Sin fotos ni logotipos de marcas: iniciales, o un icono de `IconPaths`.
- `npm run previews -- button/` pinta todos los ejemplos de Button y `npm run previews -- button/icono-a-la-derecha`, uno.

## Textos

Vale para la web, las descripciones de `registry.json`, los comentarios `///` y la documentación.

- Ve directo a lo que hace o a lo que tiene que hacer quien lee. Tutea y usa frases cortas con verbos normales: copia, pega, cambia, pulsa.
- Di qué es y qué hace. Nada de «bonito», «potente», «listo para», «sin esfuerzo» ni frases de anuncio.
- Sin «no es X, es Y» ni «sin X ni Y» cuando nadie ha dicho X. Si la diferencia importa, cuéntala una vez.
- Sin listas de tres por costumbre («accesibles, personalizables y libres») ni remates que repiten la frase anterior.
- Usa los dos puntos y las rayas solo cuando unen dos ideas.
- La negrita, solo para lo que hay que ver de un vistazo. Los encabezados dicen lo que hay debajo.
- Nombres de componentes, propiedades y comandos tal cual, en inglés. En la documentación y los `///`, entre comillas invertidas; en las descripciones de `registry.json`, sin ellas, porque la web las muestra como texto plano.
- Ortografía y tildes correctas siempre.

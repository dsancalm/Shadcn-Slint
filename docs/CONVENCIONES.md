# Convenciones de los componentes

En este documento se recogen las reglas para escribir o cambiar un componente de `registry/`. Como código de referencia se utiliza `registry/components/button.slint`.

## Origen del código (sala limpia)

- Todo el código es propio y se publica con licencia MIT-0 (ver `docs/adr/0002-licencia-mit-0.md`).
- **No se abre el código de otras librerías de componentes Slint**, incluido el paquete npm que documentaba antes esta web, ni el historial de git de este repo anterior a la reescritura. Tampoco se copia código de los widgets de Slint (`std-widgets`), que tienen otra licencia.
- Los casos de los ejemplos salen de una lista escrita con palabras propias a partir de demos públicas de otras colecciones para React. Quien escribe un ejemplo trabaja desde esa lista y no abre el código de esas demos.
- Se pueden consultar la documentación y el aspecto de [ui.shadcn.com](https://ui.shadcn.com) y su repo (medidas, variantes, comportamiento), las pautas WAI-ARIA y la documentación de Slint.
- Ningún fichero lleva cabecera de licencia ni nombre de autor.

## Estructura

```
registry/
  registry.json            # índice de items (lo lee la web)
  theme/palette.slint      # escalas de color (no se importa desde los componentes)
  theme/tokens.slint       # global Theme
  components/<nombre>.slint
  blocks/<nombre>.slint
previews/demos/<nombre>.slint   # una demo por item, obligatoria
previews/demos/<nombre>/<slug>.slint   # ejemplos del item, tantos como hagan falta
```

- Cada item es un fichero con el mismo nombre (kebab-case) que su clave en `registry.json`.
- Los imports son **relativos**: desde un componente se escribe `"../theme/tokens.slint"` o `"button.slint"`, y desde un bloque, `"../components/card.slint"`. De este modo siguen funcionando cuando el usuario copia `theme/`, `components/` y `blocks/` dentro de su carpeta `ui/`.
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

En `requires` se indican solo las importaciones directas, porque la web resuelve el resto. En `a11y` se describe el comportamiento real del componente, con las teclas por su nombre en inglés (`Enter`, `Space`, `Escape`, `Tab`, `Arrow keys`, `Home`, `End`, `PageUp`, `PageDown`, `Backspace`, `text entry`).

## API

- Se usan los nombres de shadcn/ui: componentes en PascalCase (`Card`, `CardHeader`, `CardTitle`…), enums `<Componente>Variant` y `<Componente>Size` con los valores de shadcn (`default`, `secondary`, `destructive`, `outline`, `ghost`, `link`; `default`, `sm`, `lg`, `icon`…). Los enums y structs se exportan desde el mismo fichero que el componente.
- Las propiedades son `in` para la configuración, `in-out` para el estado que el usuario puede controlar (`checked`, `value`, `open`, `current-index`) y `out` para el estado derivado. Los callbacks se nombran en pasado o en imperativo, como en Slint (`clicked`, `toggled(bool)`, `changed(value)`, `selected(index)`, `accepted(text)`).
- Cada propiedad que no sea obvia se documenta con `///`, que la web muestra en la tabla de API. El fichero empieza con un comentario `//` de una o dos líneas que dice qué es.
- Los textos visibles en castellano van solo en las demos. Los componentes no llevan textos fijos, salvo los imprescindibles, que se declaran como propiedades.
- No se guarda estado global oculto. Los datos y modelos entran por propiedades (`[string]`, `[struct]`).

## Tema

- Los colores, radios, tipografía y duraciones se toman solo de `Theme` (`Theme.primary`, `Theme.border`, `Theme.radius-md`, `Theme.text-sm`, `Theme.font-medium`, `Theme.duration-fast`). El único color suelto que se admite es `transparent`. Para obtener otros tonos se aplica `.transparentize()` o `.darker()` a un token.
- Las medidas de shadcn se traducen a px (1 unidad de Tailwind = 4px): `h-9` = 36px, `px-4` = 16px, `rounded-md` = `Theme.radius-md`, `text-sm` = `Theme.text-sm`.
- Los componentes no fijan `font-family`, porque la aplica la ventana del usuario (`default-font-family: Theme.font-sans`).
  La única excepción es el texto que representa código o datos tabulares de ancho fijo (bloques de código, atajos, cifras alineadas), que usa `font-family: Theme.font-mono`.

## Interacción y accesibilidad

- Todo control interactivo tiene: `FocusScope` con `enabled`, anillo con `FocusRing` (solo con foco de teclado), `TouchArea` con `mouse-cursor: pointer`, estado `enabled` que baja la opacidad al 50 %, y `accessible-role`, `accessible-label`, `accessible-enabled` y, si aplica, `accessible-checked`, `accessible-value`, `accessible-action-default`.
- El foco visible sigue este patrón, copiado de `button.slint`:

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

- `FocusRing` va como último hijo de un elemento que **no** sea un layout, ya que ocupa su tamaño. Si el componente raíz es un layout, el control se envuelve en un `Rectangle`.
- `forward-focus` permite enfocar el control desde fuera con `control.focus()`, y en ese caso se ve el anillo. Si el control se enfoca a sí mismo al hacer clic, se añade `root.keyboard-focus = false;` justo después de `focus.focus();`.
- Al volver a la ventana (`window-activation`) o cerrar un popup (`popup-activation`), el anillo queda como estaba. Por eso esos motivos no cambian `keyboard-focus`, que tampoco se borra en `focus-lost`.
- El teclado sigue las pautas WAI-ARIA: Enter y Espacio activan, las flechas mueven dentro de un grupo, Escape cierra las superposiciones y Home y End van a los extremos de una lista.
- Todo texto que se oiga o se lea es una propiedad, también las descripciones accesibles («page», «today»…).
- Al mantener pulsado Enter o Espacio, el control se activa una sola vez. Para ello se escribe `if !event.repeat { root.clicked(); }` y después `return accept;`.
- Los popups usan `PopupWindow` con la `close-policy` adecuada. Un diálogo modal atrapa el foco y se cierra con Escape.
- Las animaciones se escriben con `animate … { duration: Theme.duration-fast; easing: ease-out; }`. El componente no puede depender de un temporizador para verse bien en una captura estática.

## Iconos

- Los iconos se pintan con `Icon { source: IconPaths.check; size: 16px; color: …; }`. Si falta un trazo, se dibuja a mano en la cuadrícula de 24×24 y se añade a `registry/components/icon-paths.slint`. No se copian paths de Lucide ni de otro set.
- Cada icono nuevo se añade también a la demo `previews/demos/icon-paths.slint`, que es el catálogo de iconos. Si falta, el build falla.

## Demos y previews

- `previews/demos/<nombre>.slint` exporta un componente y empieza con directivas `//!` (`size`, `top`, `fill`, `set`, `click`, `rclick`, `hover`, `key`; ver [Directivas de las demos](DESARROLLO.md#directivas-de-las-demos)). Con `key` se puede comprobar el teclado en una demo de prueba (por ejemplo `//! key: Tab` muestra el anillo de foco).
- Se renderiza con `./previews/target/release/previews registry previews/demos public/previews <nombre>…` (o `npm run previews -- <nombre>`). Se revisan **las dos** capturas (`-dark` y `-light`): no debe haber texto cortado ni solapes, y la alineación debe ser la de shadcn.
- La web muestra la demo como ejemplo de uso, así que el código tiene que ser limpio y los textos, en castellano. Lo que solo haga falta para la captura se pone en las directivas.

## Ejemplos

- Cada ejemplo enseña un caso concreto: `previews/demos/<item>/<slug>.slint`, con el slug en castellano, en kebab-case y sin tildes. Salen en `/docs/components/<item>/examples/`.
- La primera línea es `//! title: Icono a la derecha`, de dos a seis palabras y sin punto final. La segunda es `//! size:`, ajustado al contenido. Sin `title` el build falla.
- El ejemplo está pensado para copiarlo, por lo que es corto, lleva textos creíbles y no incluye nada que solo sirva para la captura. Lo que parece interactivo tiene que funcionar.
- No se usan fotos ni logotipos de marcas. En su lugar se ponen iniciales o un icono de `IconPaths`.
- `npm run previews -- button/` pinta todos los ejemplos de Button y `npm run previews -- button/icono-a-la-derecha`, uno.

## Textos

Estas reglas se aplican a la web, las descripciones de `registry.json`, los comentarios del código y la documentación.

El estilo es el de una documentación técnica sobria: frases completas que describen qué es cada cosa, para qué sirve y cómo se usa.

- Las convenciones, las decisiones de diseño, el glosario y los comentarios del código interno (web, scripts, tests y renderizador) se escriben en forma impersonal («se copia», «se puede usar»). La web, los README, [Desarrollo](DESARROLLO.md) y los comentarios de `registry/` y de las demos dan instrucciones a quien los lee, por lo que tutean y usan verbos normales: copia, pega, cambia, pulsa.
- Se evitan las frases de anuncio y palabras como «bonito», «potente», «listo para» o «sin esfuerzo».
- No se niega algo que nadie ha dicho («no es X, es Y»). Si la diferencia importa, se explica una vez.
- Las enumeraciones llevan los elementos que hagan falta, sin completar tres por costumbre. El final de un párrafo no repite lo que ya se ha dicho.
- Los dos puntos, los puntos y coma y las rayas no sustituyen a un verbo ni a un punto. Si una descripción encadena varios, se parte en frases.
- La negrita se reserva para lo que hay que ver de un vistazo. Los encabezados dicen lo que hay debajo.
- Los nombres de componentes, propiedades y comandos se dejan tal cual, en inglés. En la documentación y los `///` van entre comillas invertidas. En las descripciones de `registry.json` van sin ellas, porque la web las muestra como texto plano.
- La ortografía y las tildes tienen que ser correctas siempre.

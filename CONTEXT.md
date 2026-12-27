# Glosario

- **Registro** (`registry/`): la fuente única de los componentes. Su índice es `registry.json`, y de ella salen la web, las previews y los ficheros descargables.
- **Item**: cada entrada del registro. Puede ser de tipo `registry:ui` (componente que se instala), `registry:lib` (utilidad interna que importan otros items, como `focus-ring`) o `registry:block` (pantalla compuesta de varios componentes). El **tema** (`theme/`) no cuenta como item, aunque es la base de todos.
- **Tema** (`Theme`): global de Slint que contiene los tokens semánticos de shadcn/ui (`background`, `primary`, `border`…), el modo claro/oscuro, el color base y el color de tema.
- **Demo**: ejemplo principal de un item, en `previews/demos/<item>.slint`. La web muestra su código y el renderizador genera con él la **preview** (PNG claro y oscuro).
- **Ejemplo**: caso de uso concreto de un item, en `previews/demos/<item>/<slug>.slint`. Tiene su propia preview y aparece en la página de ejemplos del componente.
- **Instalar**: copiar los ficheros de un item y de sus dependencias en la carpeta `ui/` del proyecto, a mano o con `curl` desde `/r/files/`. No hay paquete ni CLI.
- **Sala limpia**: regla con la que se escribe el código del registro. Se explica en `docs/adr/0003-reescritura-en-sala-limpia.md`.
- **API**: nombres de shadcn/ui adaptados a Slint. Se explica en `docs/adr/0004-api-al-estilo-shadcn.md`.

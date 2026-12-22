# Glosario

- **Registro** (`registry/`): la fuente única de los componentes. `registry.json` es su índice; la web, las previews y los ficheros descargables salen de ahí.
- **Item**: cada entrada del registro. Tipos: `registry:ui` (componente que se instala), `registry:lib` (utilidad interna que otros importan, como `focus-ring`), `registry:block` (pantalla compuesta de varios componentes) y el **tema** (`theme/`), que no es un item sino la base de todos.
- **Tema** (`Theme`): global de Slint con los tokens semánticos de shadcn/ui (`background`, `primary`, `border`…), el modo claro/oscuro, el color base y el color de tema.
- **Demo**: `previews/demos/<item>.slint`, el ejemplo que la web muestra como código y que el renderizador convierte en **preview** (PNG claro y oscuro).
- **Ejemplo**: `previews/demos/<item>/<slug>.slint`, un caso de uso concreto de un item. Tiene su preview y sale en la página de ejemplos del componente.
- **Instalar**: copiar los ficheros de un item y de sus dependencias en la carpeta `ui/` del proyecto, a mano o con `curl` desde `/r/files/`. No hay paquete ni CLI.
- **Sala limpia**: regla de escritura del código del registro; ver `docs/adr/0003-reescritura-en-sala-limpia.md`.
- **API**: nombres de shadcn/ui adaptados a Slint; ver `docs/adr/0004-api-al-estilo-shadcn.md`.

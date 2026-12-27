# 1. Los componentes viven en este repo, sin paquete npm

Fecha: 2026-12-21 · Estado: aceptada

La web documentaba un paquete npm de componentes Slint de otro autor y leía todos los datos de `node_modules`. Se quería disponer de componentes propios que cualquiera pudiera usar sin depender de nadie.

**Decisión.** La fuente es `registry/` en este repo. La web lee `registry/registry.json`, publica cada fichero en `/r/files/<ruta>` y un JSON por item en `/r/<nombre>.json` con la forma de item de registro de shadcn. Los componentes se instalan copiando los ficheros o con `curl`. No hay CLI propio ni paquete, porque no hacen falta para copiar ficheros y serían otra pieza que mantener.

**Consecuencias.** Se elimina esa dependencia, Dependabot deja de traer versiones del paquete y las páginas de CLI, MCP y registros de la comunidad del paquete desaparecen.

# 1. Los componentes viven en este repo, sin paquete npm

Fecha: 2026-12-21 · Estado: aceptada

La web documentaba el paquete npm `slintcn` (de otro autor) y leía todo de `node_modules`. Queremos componentes propios que cualquiera pueda usar sin depender de nadie.

**Decisión.** La fuente es `registry/` en este repo. La web lee `registry/registry.json`, publica cada fichero en `/r/files/<ruta>` y un JSON por item en `/r/<nombre>.json` con la forma de item de registro de shadcn. Se instala copiando o con `curl`; no hay CLI propio ni paquete (no hace falta para copiar ficheros y sería otra pieza que mantener).

**Consecuencias.** Se quitan la dependencia `slintcn`, Dependabot deja de traer versiones del paquete y las páginas de CLI, MCP y registros de la comunidad del paquete desaparecen.

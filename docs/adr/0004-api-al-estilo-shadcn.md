# 4. API al estilo shadcn/ui, idiomática en Slint

Fecha: 2026-12-21 · Estado: aceptada

Al reescribir los componentes (ADR 3) había que elegir una API nueva. Quien llega aquí conoce shadcn/ui, y los agentes de IA también.

**Decisión.** Los componentes usan los nombres de shadcn/ui: componentes en PascalCase y sus partes (`Card`, `CardHeader`, `CardTitle`…), enums `<Componente>Variant` y `<Componente>Size` con sus valores (`default`, `secondary`, `destructive`, `outline`, `ghost`, `link`; `sm`, `lg`, `icon`…). El tema es un `global Theme` con los tokens semánticos de las variables CSS de shadcn (`background`, `primary`, `border`, `ring`, `chart-1…5`, `sidebar-*`…), modo claro/oscuro y color base. Donde Slint no permite lo mismo que React (un solo `@children`, sin bucles), se usan modelos por propiedad (`[struct]`) y callbacks, al modo de Slint.

**Consecuencias.** La API no es compatible con la anterior. Las reglas prácticas están en `docs/CONVENCIONES.md`.

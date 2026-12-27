# 4. API al estilo shadcn/ui, idiomática en Slint

Fecha: 2026-12-21 · Estado: aceptada

Al reescribir los componentes (ADR 3) era necesario elegir una API nueva. Tanto las personas que llegan a este repositorio como los agentes de IA conocen ya shadcn/ui.

**Decisión.** Los componentes usan los nombres de shadcn/ui. Los componentes y sus partes van en PascalCase (`Card`, `CardHeader`, `CardTitle`…) y los enums se llaman `<Componente>Variant` y `<Componente>Size`, con los valores de shadcn (`default`, `secondary`, `destructive`, `outline`, `ghost`, `link`; `sm`, `lg`, `icon`…). El tema es un `global Theme` con los tokens semánticos de las variables CSS de shadcn (`background`, `primary`, `border`, `ring`, `chart-1…5`, `sidebar-*`…), modo claro/oscuro y color base. Donde Slint no permite lo mismo que React (un solo `@children`, sin bucles), se usan modelos por propiedad (`[struct]`) y callbacks, que es lo habitual en Slint.

**Consecuencias.** La API no es compatible con la anterior. Las reglas prácticas están en `docs/CONVENCIONES.md`.

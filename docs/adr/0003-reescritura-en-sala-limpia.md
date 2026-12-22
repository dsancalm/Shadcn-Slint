# 3. Reescritura en sala limpia

Fecha: 2026-12-21 · Estado: aceptada

El código del paquete npm que documentaba antes la web es MIT con copyright de su autor: la licencia exige conservar ese aviso en cualquier copia o parte sustancial, así que no basta con borrarlo para publicarlo sin autor.

**Decisión.** Todo el registro se reescribe desde cero. Quien escribe código del registro no abre el código de ese paquete ni de otras librerías de componentes Slint, ni el historial de git anterior a la reescritura ni los widgets de Slint (otra licencia). Se trabaja desde la API y el aspecto públicos de shadcn/ui, las pautas WAI-ARIA y la documentación de Slint. Los iconos se dibujan a mano en lugar de usar los de Lucide. Los colores base son los valores de la paleta de Tailwind (datos, no obra protegida).

**Consecuencias.** La API pasa a seguir los nombres de shadcn/ui y cambia respecto a la anterior; se mantienen los nombres de los items y sus URL. Los ejemplos de cada componente siguen la misma regla: la lista de casos salió de analizar ReUI (MIT, con autor), y quien escribió los ejemplos trabajó solo desde esa lista, sin abrir su código. Las normas prácticas están en `docs/CONVENCIONES.md`.

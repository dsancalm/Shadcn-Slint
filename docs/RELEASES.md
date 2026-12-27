# Releases

Se versionan los `.slint` de `registry/`, que es lo que se copia. Los cambios que solo tocan la web, las demos o la CI no generan release.

Cuando la CI de `main` acaba en verde, `.github/workflows/release.yml` publica una pre-release con el tag, las notas y `shadcn-slint.zip` (la carpeta `ui/` completa y la licencia). Pasarla a final se hace a mano: edita la release, pon «Release label» en «None» y pulsa «Update release».

La versión sale de los títulos de los PR que tocaron esos ficheros desde la última versión publicada, sea pre-release o final. Si fusionas con squash, deja el título del PR como título del commit.

| Título del PR | Versión |
|---|---|
| Con `!`: `feat!: …`, `fix!: …` (rompe lo que ya usaba alguien) | mayor; en 0.x, menor |
| `feat: …` | menor |
| Cualquier otro | parche |

La primera es `v0.1.0`. De 0.x no se pasa sola a `v1.0.0`: cuando la API se dé por estable, un PR quita esa excepción de `nextVersion` en `src/lib/release.mjs` y el siguiente cambio con `!` será la `v1.0.0`.

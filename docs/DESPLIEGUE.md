# Despliegue de la web

El workflow `.github/workflows/pages.yml` despliega la web en GitHub Pages en cada push a `main`. También se puede lanzar a mano. En los pull requests solo construye, así cualquier cambio comprueba que todas las demos compilan y se renderizan.

En un fork hay que activarlo una vez: **Settings → Pages → Source: GitHub Actions**.

## Si falla la comprobación de licencias

La CI falla si `THIRD-PARTY-NOTICES.md` no coincide con los lockfiles. Le pasará a los PR de Dependabot que suban una fuente o una crate del playground. Se arregla ejecutando este comando en su rama y subiendo el fichero. Necesita `cargo-about` (ver [Requisitos](DESARROLLO.md#requisitos)):

```bash
npx astro build && npm run notices
```

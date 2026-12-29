# Contributing

You can write issues and pull requests in English or Spanish. The documents in `docs/` are in Spanish.

By taking part you accept the [code of conduct](CODE_OF_CONDUCT.md).

## Issues

To report a problem, include what the [Help](../README.md#help) section of the README asks for. If you want to add a component or change an API, open an issue before you write the code, so that we can agree on the approach.

## Pull requests

1. Fork the repository and create a branch from `main`.
2. Set up the project as explained in [Development](../docs/DESARROLLO.md#desarrollo-local).
3. Make the change following the [conventions](../docs/CONVENCIONES.md). They cover components, demos, examples and texts.
4. Run `npm run lint` and `npm test`. If you changed a component, a demo or an example, also run `npm run previews -- <name>` and look at the dark and light captures in `public/previews/`.
5. Open the pull request with a title such as `fix: summary`. The types are `feat`, `fix`, `docs`, `refactor`, `test`, `ci` and `chore`. The type decides [whether a version is published](../docs/DESARROLLO.md#releases).

Each pull request should make one change. CI builds the whole website and has to pass before the merge.

## Origin of the code

The components are written from scratch, and contributions are published under [MIT-0](../LICENSE), without attribution. Do not copy code, icons or images from other libraries, including Slint's own widgets. The [conventions](../docs/CONVENCIONES.md#origen-del-código-sala-limpia) list what you can consult.

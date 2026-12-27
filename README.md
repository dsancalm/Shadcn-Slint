<p><img src=".github/assets/banner.png" alt="shadcn-slint: Slint UI components, shadcn/ui style" width="1344"></p>

# shadcn-slint

**English** · [Español](README.es.md)

UI components for [Slint](https://slint.dev), in the style of [shadcn/ui](https://ui.shadcn.com), that you copy into your project and change as you like.

[![CI](https://img.shields.io/github/actions/workflow/status/dsancalm/Shadcn-Slint/pages.yml?branch=main&label=CI)](https://github.com/dsancalm/Shadcn-Slint/actions/workflows/pages.yml)
[![License](https://img.shields.io/github/license/dsancalm/Shadcn-Slint?label=license)](LICENSE)

**Website (in Spanish):** https://dsancalm.github.io/Shadcn-Slint/

## What it solves

shadcn/ui is made for React. These are its components written in Slint, with the same names and variants, for desktop and embedded applications.

As well as the [components](https://dsancalm.github.io/Shadcn-Slint/docs/components/), there are [complete screens](https://dsancalm.github.io/Shadcn-Slint/docs/blocks/) built with them (login, pricing, settings and others) and a [theme](https://dsancalm.github.io/Shadcn-Slint/docs/theming/) with the shadcn/ui tokens, light and dark modes, and colors you choose with a property.

Each component page shows a preview in light and dark, rendered with the real Slint engine, and the code of the demo. It also has the API (properties, callbacks, enums and structs), taken from the code itself, and accessibility notes on focus, the keyboard and closing with Escape.

You can edit the demo code and try it in the [playground](https://dsancalm.github.io/Shadcn-Slint/playground/).

## Installation

You need a project with Slint 1.19 or later. There is no package or CLI: you download the `.slint` files into your `ui/` folder. For Button, from the root of the project:

```bash
base=https://dsancalm.github.io/Shadcn-Slint/r/files
for f in theme/palette.slint \
         theme/tokens.slint \
         components/focus-ring.slint \
         components/icon-paths.slint \
         components/icon.slint \
         components/spinner.slint \
         components/button.slint; do
  [ -e "ui/$f" ] || curl -fsSL --create-dirs -o "ui/$f" "$base/$f"
done
```

Each [component page](https://dsancalm.github.io/Shadcn-Slint/docs/components/) has its own command, which also downloads the theme and the dependencies, and the full code if you would rather copy it by hand.

## Usage

In `ui/app.slint`:

```slint
import { Button, ButtonVariant } from "components/button.slint";
import { Theme } from "theme/tokens.slint";

export component AppWindow inherits Window {
    background: Theme.background;
    default-font-family: Theme.font-sans;

    VerticalLayout {
        padding: 24px;
        alignment: start;
        Button {
            text: "Save";
            variant: ButtonVariant.outline;
            clicked => { debug("saved"); }
        }
    }
}
```

## Documentation

The [website](https://dsancalm.github.io/Shadcn-Slint/docs/) explains how to install and use the components. To work on this repository (all in Spanish):

- [Development](docs/DESARROLLO.md): how it is built, local development, deployment and releases.
- [Conventions](docs/CONVENCIONES.md): rules for writing components, demos and examples.
- [Design decisions](docs/adr/) and [glossary](CONTEXT.md).

## Help

If something fails or you have a question, [open an issue](https://github.com/dsancalm/Shadcn-Slint/issues). Say which component it is, which Slint version you use and the smallest piece of code that shows the problem.

## Contributing

Contributions are welcome. Before opening a pull request, read the [conventions](docs/CONVENCIONES.md) and check your change locally as explained in [Development](docs/DESARROLLO.md#desarrollo-local), both in Spanish.

## License

[MIT-0](LICENSE): use it, copy it, modify it and redistribute it as you like, without attribution. The components were written from scratch for this repo ([ADR 3](docs/adr/0003-reescritura-en-sala-limpia.md), in Spanish).

The website does distribute third-party material: two fonts and the playground engine, which is under GPL-3.0. Their licenses are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

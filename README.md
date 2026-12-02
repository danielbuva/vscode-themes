# dani’s VS Code themes

I made nya, danica, and laurent for friends. I made cute theme for myself.

[**Try the four themes in your browser**](https://danielbuva.github.io/vscode-themes/) · [How they were built](docs/CASE-STUDY.md)

| [nya](https://danielbuva.github.io/vscode-themes/?theme=nya) | [danica](https://danielbuva.github.io/vscode-themes/?theme=danica) |
| --- | --- |
| [![TypeScript on nya’s plum editor, with a hot-pink status bar](themes/nya/screenshots/overview.webp)](https://danielbuva.github.io/vscode-themes/?theme=nya) | [![TypeScript on danica’s grape editor, with lime names and an orange cursor](themes/danica/screenshots/overview.webp)](https://danielbuva.github.io/vscode-themes/?theme=danica) |
| Pink on plum. Bold keywords give your eye something to catch in a sea of pink. [Install nya](https://marketplace.visualstudio.com/items?itemName=dani.nya) · [Design notes](themes/nya/DESIGN.md) | Made for Danica and co-designed with her. Punctuation sinks into deep grape and the names you follow through a file light up lime. [Install danica](https://marketplace.visualstudio.com/items?itemName=dani.danica) · [Design notes](themes/danica/DESIGN.md) |

| [laurent](https://danielbuva.github.io/vscode-themes/?theme=laurent) | [cute theme](https://danielbuva.github.io/vscode-themes/?theme=cute-theme) |
| --- | --- |
| [![TypeScript in amber, teal and pink against laurent’s near-black workbench](themes/laurent/screenshots/overview.webp)](https://danielbuva.github.io/vscode-themes/?theme=laurent) | [![Candy-colored TypeScript on gray in cute theme, with its mauve title bar and black status bar](themes/cute-theme/screenshots/overview.webp)](https://danielbuva.github.io/vscode-themes/?theme=cute-theme) |
| A vivid black theme minus blue, made for Laurent. The frame stays quiet, with lavender standing in for blue from function calls to the terminal. [Install laurent](https://marketplace.visualstudio.com/items?itemName=dani.laurent) · [Design notes](themes/laurent/DESIGN.md) | The first theme I made, for myself. A soft gray editor, candy-colored code and a tab that looks like a pat of butter. [Install cute theme](https://marketplace.visualstudio.com/items?itemName=dani.cute-theme-hi) · [Design notes](themes/cute-theme/DESIGN.md) |

Each picture shows the same TypeScript fixture in desktop VS Code. The gallery shows the refinements in this repository. The install links open the published Marketplace versions.

## Pick one for your editor

Follow an install link above, then run **Preferences: Color Theme** in the Command Palette and select the theme by name. To install from a terminal with the VS Code CLI on your path, use any one of these commands.

```sh
code --install-extension dani.nya
code --install-extension dani.danica
code --install-extension dani.laurent
code --install-extension dani.cute-theme-hi
```

Each extension ships independently and keeps its original publisher, ID and picker label. All four candidate VSIXs were installed and exercised on macOS at their original VS Code minimums, **1.76.0** for nya, danica and laurent, and **1.69.0** for cute theme. The gallery captures use **1.148.0**. [Compatibility and repository audit](docs/AUDIT.md)

## Palette notebook

These are the actual workbench colors in the theme files. Follow a design note above for the syntax palette and the reasoning behind it.

<!-- palette:start -->

| Theme | Editor | Text | Cursor | Active tab | Status bar |
| --- | --- | --- | --- | --- | --- |
| [cute theme](themes/cute-theme/DESIGN.md) | `#cecece` | `#786078` | `#786078` | `#f6d691` | `#000000` |
| [danica](themes/danica/DESIGN.md) | `#190231` | `#bea6f7` | `#ff910a` | `#250b41` | `#330066` |
| [laurent](themes/laurent/DESIGN.md) | `#141417` | `#c8c8c8` | `#ffb638` | `#141417` | `#0f0f11` |
| [nya](themes/nya/DESIGN.md) | `#28011e` | `#f7a6f0` | `#d421a7` | `#410b3b` | `#d421a7` |

<!-- palette:end -->

## Work on a theme

Open a theme’s folder in VS Code and press **F5** for a development window. The shared tools live at the repository root. [Contributor guide](CONTRIBUTING.md)

```sh
npm ci
npm run check
npm test
npm run package -- nya
```

- To compare a change in the editor, use the [visual test guide](docs/VISUAL.md).
- To build or release an individual VSIX, use the [release guide](docs/RELEASING.md).
- For the project’s history, see the [refinement notes](docs/REFINEMENT.md), [Marketplace measurements](docs/IMPACT.md) and [credits and license record](docs/PROVENANCE.md).

Dani’s contributions to the themes and the shared tooling and documentation are MIT licensed. Third-party materials keep their original notices. [License](LICENSE) · [Credits and provenance](docs/PROVENANCE.md)

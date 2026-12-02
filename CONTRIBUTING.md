# Working on the themes

Start with the theme you want to change. Each directory in `themes/` is a complete VS Code color-theme extension. Open one in VS Code and press **F5**. In the development window, run **Preferences: Color Theme** and choose its existing picker label. Open the sample files from `fixtures/src/` to see the same code used in the gallery.

## Where a change belongs

| Change | Edit here |
| --- | --- |
| A workbench color, TextMate rule or semantic token | The JSONC file named by `contributes.themes[].path` in the extension’s `package.json` |
| A theme’s identity, display name, editor base, compatibility or packaged files | That extension’s manifest. The published identity, picker label and base are compatibility contracts. |
| The reason for a color, a collaborator credit or a design trade-off | The extension’s `DESIGN.md`. Its palette table is checked against the theme. |
| The sample code in a screenshot | `fixtures/src/`. Keep the deliberate TypeScript error in `palette.ts` so the diagnostics scene has something to show. |
| Gallery captions and scenes | `site/catalog.mjs`. Colors come from the theme files and captures come from VS Code. |
| A user-facing change | The affected extension’s `CHANGELOG.md` |

The reference captures in `docs/comparisons/` preserve the 2026 design pass. The active regression baselines live in `docs/visual-baselines/`. The gallery uses optimized captures in `site/captures/` plus one overview in each extension’s `screenshots/` folder. The root README, extension README and public gallery share that overview.

## Change a palette or support a new surface

1. Read the theme’s design notes, then find the existing color or selector in the contributed JSONC. For a new workbench surface, look up its registered ID and decide which existing accent or surface serves the same role. [VS Code theme color reference](https://code.visualstudio.com/api/references/theme-color)
2. Open a representative fixture. For a syntax change, inspect the affected text with **Developer: Inspect Editor Tokens and Scopes**. Check both a declaration and a use. Record the language and extension if the result depends on a semantic-token provider.
3. Run the commands below from the repository root, using Node 24 and the committed npm lockfile. Read the contrast report when changing text or selection colors. Consider the effects on adjacent text, style and focus before changing a deliberately quiet accent. [Validation rules and registry updates](tools/validation.md)
4. Render and inspect the affected scenes. Pair the change with its before/after view in your pull request. If the new appearance is intentional, update the appropriate visual reference and gallery assets. [Visual test and acceptance procedure](docs/VISUAL.md)

```sh
npm ci
npm run format
npm run validate
npm run validate -- --contrast
npm run docs:generate
npm run docs:check
npm test
```

To introduce a workbench color added after the pinned editor version, update the color registry from a real VS Code build and review the registry diff. Install each candidate at its declared minimum editor version before proposing a higher floor. [Compatibility record](docs/AUDIT.md)

## Refresh the gallery

For one theme, run the following commands on the reference capture machine. Asset import uses the `cwebp` command from libwebp to losslessly encode the editor PNGs. Choose a fresh output directory for each change and supply that same path to the import command. The capture metadata ties the images to the fixture and theme files. Review the new images before committing them.

```sh
npm run shots -- --themes nya --out shots/nya-selection-review
npm run preview:assets -- --from shots/nya-selection-review --theme nya
npm run preview:build
python3 -m http.server 8000 --directory dist/preview
```

Open `http://localhost:8000/`. Check the overview, choose a language, compare two themes, and follow an install link. Changing a shared fixture affects every theme. Omit the theme arguments on the capture and import commands to regenerate all four. The static build can be served from a subdirectory. [Public gallery](https://danielbuva.github.io/vscode-themes/)

## Package the result

```sh
npm run package -- nya
npm run test:install -- nya
```

Leave off `-- nya` for the full collection. The archives go into `dist/` and the install smoke test uses a temporary profile and extensions folder. Release readiness, version choices, publishing approval and recovery are covered in the [release guide](docs/RELEASING.md).

## Add another theme

- Create a directory under `themes/` with its own manifest, contributed JSONC, icon, README, changelog, design notes and applicable license notices. Dani’s contributions to the collection and its tooling use the [MIT license](LICENSE). Keep the original notices for any upstream work you use. Give it a distinct publisher/name ID and picker label, choose the intended VS Code base and engine range, and list its distributable files in the manifest. For published themes, record the identity contract in `tools/check.mjs`.
- Add the theme’s short introduction to `site/catalog.mjs`. Add a gallery entry and install link to the root README. The root palette generator and packager discover the directory.
- Capture the new theme, import its overview and scenes, review its resolved colors, and add regression baselines. If its engine floor is new to the collection, add that version to the CI matrix and its official archive digest to the floor test runner. Run the checks and packaging workflow above.
- Verify the public listing and rights before enabling a distribution channel. Marketplace evidence is dated independently. [Impact record](docs/IMPACT.md) · [Provenance](docs/PROVENANCE.md)

For a first publication, run the validation, browser, render and package checks and install the candidate in a fresh profile. The upgrade preflight reads an existing public release, so it first applies to the second release. After the owner approves the first publication, record the published contract and refresh the Marketplace snapshot.

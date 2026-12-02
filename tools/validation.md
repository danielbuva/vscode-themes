# Checking a theme change

Run `npm ci`, then `npm run validate`, `npm test`, and `npm run format:check`. These commands work offline after dependency installation. The theme contribution in each extension’s `package.json` points to the hand-edited JSONC source. Use `npm run format` to apply the collection’s grouped layout. Custom comments are retained with whitespace-only formatting, and token rules keep their order. A duplicate key or parse error stops the formatter before it writes any files.

## What fails a check

- Syntax errors, duplicate properties, unknown workbench IDs, unsupported style properties, invalid colors, malformed semantic selectors, and wrong value types. Theme JSONC accepts comments and trailing commas. Extension manifests use strict JSON.
- Broken theme paths, icons, includes or references to TextMate files, including an asset omitted from the package’s file list. The validator walks JSON includes and rejects cycles. For an external `.tmTheme` file it checks the asset path. The desktop probes exercise the collection’s native JSONC themes.
- Changes to a published ID, saved theme label, workbench base, or declared VS Code range. The legacy contracts live at the top of [check.mjs](check.mjs). Add a contract when a new extension needs the same upgrade guarantee. The VSIX build and desktop compatibility jobs verify packaging and installation.
- An explicit editor foreground with contrast below 3:1 on its opaque editor background. This project threshold catches severe plain-text regressions. The light theme’s mauve text on gray measures 3.57:1.

## What needs a visual decision

The checker reports ratios below 4.5:1 for explicit text/background pairs in the editor, sidebar, badge, button, input, status bar and terminal. It composites foreground alpha over the background before calculating sRGB luminance. Inherited colors and translucent backgrounds need the actual underlying surface to establish a ratio. To inspect each distinct syntax color on the editor background, run `npm run validate -- --contrast`. Compare changes in the real editor, including selection and focus states. [WCAG contrast calculation](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

Advisories also flag opaque overlays on color IDs the editor marks as requiring transparency, repeated scope selectors, and properties shadowed by a later rule with the *same* selector. A more specific selector can legitimately override a broader one. Semantic token types and modifiers are extensible, so the checker validates their grammar and styles. Use the real VS Code token inspector to identify which rule won for a particular language provider. [Color theme schema](https://github.com/microsoft/vscode/blob/661626d0e72f97806550790a98fb87116c9db825/src/vs/workbench/services/themes/common/colorThemeSchema.ts) · [Semantic highlighting guide](https://code.visualstudio.com/api/language-extensions/semantic-highlight-guide)

## Refreshing the color registry

The checked-in [registry](data/workbench-colors.json) was exported from a clean desktop VS Code 1.148.0 session. It records 1,007 registered IDs from core and bundled extensions, plus the subset with transparency constraints. Four exact Error Lens IDs used by laurent are recognized separately. Check the contributing extension’s manifest before adding another external ID. [Error Lens color contributions](https://github.com/usernamehw/vscode-error-lens/blob/master/package.json) · [VS Code color registrations](https://github.com/microsoft/vscode/blob/661626d0e72f97806550790a98fb87116c9db825/src/vs/platform/theme/common/colorUtils.ts)

When adopting a new reference editor, point the following command at its desktop executable. It launches an isolated profile with an empty extensions directory, reads `vscode://schemas/workbench-colors` through the extension API and writes the snapshot on success.

```sh
node tools/update-color-registry.mjs "/Applications/vscode.app/Contents/MacOS/Code"
git diff -- tools/data/workbench-colors.json
npm run validate
```

Review removed IDs and any new transparency constraints. If you use a newly introduced workbench color, check an older supported editor and record what it falls back to. The registry version describes the validation reference. Each extension’s manifest and minimum-version desktop probe establish its compatibility floor.

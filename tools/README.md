# Theme tools

Run the tools from the repository root after `npm ci`. Each command reads the individual extension manifests and theme files where applicable.

| Task | Command or guide |
| --- | --- |
| Validate manifests, colors, token rules and readability | `npm run validate` or `npm run validate -- --contrast` · [Validation details](validation.md) |
| Format JSONC or check its layout | `npm run format` or `npm run format:check` |
| Test changes | `npm test` |
| Refresh the README palette or check for drift | `npm run docs:generate` or `npm run docs:check` |
| Compare a desktop editor render to the visual baseline | `npm run visual` · [Capture environment and baseline acceptance](../docs/VISUAL.md) |
| Render the full fixture gallery | `npm run shots` · [Preview asset workflow](../CONTRIBUTING.md#refresh-the-gallery) |
| Package and install into a clean test profile | `npm run package` then `npm run test:install` · [Release guide](../docs/RELEASING.md) |
| Refresh dated public metrics | [Measurement sources and command](../docs/IMPACT.md) |

The shared maintenance guide covers adding a theme, introducing a workbench color and building the public gallery. [Contributing](../CONTRIBUTING.md)

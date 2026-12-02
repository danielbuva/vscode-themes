# vs code themes made for me and my friends!

Dani made nya, danica, and laurent for friends, and made cute theme for their own editor. Each began with a different brief. **nya** makes almost everything pink and uses type weight to keep keywords recognizable. **danica**, co-designed with Danica, sends punctuation into the background and brings names forward in lime. **laurent** puts vivid syntax in a charcoal frame with lavender anywhere blue might have slipped in. **cute theme**, Dani’s first, pairs candy-colored code with a gray desktop and a butter-yellow tab. The original question was artistic. Maintaining the four brings an engineering question with it. How do you tell when a change breaks a color someone relies on?

[Compare nya and danica on the same file](https://danielbuva.github.io/vscode-themes/?theme=nya&compare=danica&scene=overview)

## The bug a palette sheet would miss

Cute theme shipped in 2022 with a mauve editor foreground. In the 2023 repository changes, ordinary Python identifiers nearly disappeared even though that setting still read mauve. Those changes never reached Marketplace 0.0.1. The design pass caught the regression while preparing the next release. A broad TextMate rule for `source` supplied `#cbcbcb` over the editor’s `#cecece` gray. Looking at the workbench foreground alone would have missed the problem.

The refinement changed that rule to the mauve already in the theme, `#786078`. Relative-luminance contrast for that foreground and background went from **1.03:1 to 3.57:1**. In the comparison below, look at the names between the colored keywords and the punctuation. The orange keywords still measure **1.74:1**. Bright-on-gray syntax remains a deliberate limitation for readers who need stronger contrast. [Original theme file](https://github.com/danielbuva/vscode-themes/blob/862f21c7624254e00e996696845badfc9f46ec42/themes/cute-theme/themes/cute%20theme-color-theme.json) · [Refinement notes](REFINEMENT.md)

![The Python imports before refinement on the left and afterward on the right. The module names colorsys, dataclasses and typing become visible in mauve.](figures/cute-python-imports.png)

Detail from the import block in the same Python file. [Full-size before/after capture](comparisons/cute-theme-lang-palette_py.jpg) · [Published package comparison](IMPACT.md#what-was-in-the-published-packages)

## What determines the color under the cursor?

A grammar assigns each token a stack of TextMate scopes. A more specific matching selector can win over a broad `source` rule. If equally specific selectors set the same property, their order matters. This is why the formatter can sort workbench keys but preserves the sequence of token rules. [VS Code syntax highlighting guide](https://code.visualstudio.com/api/language-extensions/syntax-highlight-guide)

A language service can then identify what the symbol means. In laurent, a TypeScript property declaration has a gray semantic foreground, while a reference to that property has an orange one. In nya the one explicit semantic override colors parameters pink. All four opt into semantic highlighting. What reaches the screen also depends on the language provider and the user’s settings. The **Developer: Inspect Editor Tokens and Scopes** command shows which layers affected a token. [VS Code semantic highlighting guide](https://code.visualstudio.com/api/language-extensions/semantic-highlight-guide)

Try it on the `swatch` parameter in the fixture. Compare its declaration with its use in `swatch.name`, then inspect `name` itself. A small set of intentionally different symbols tells you more about a theme than a screen of keywords. [TypeScript fixture](../fixtures/src/palette.ts)

## One source, several ways to check it

| Input | What consumes it | What it answers |
| --- | --- | --- |
| Each manifest and its hand-edited JSONC theme | VS Code, the validator and the VSIX packager | Which extension installs, which theme loads, and which keys and values ship? |
| The same fixture workspace, including a deliberate TypeScript error and Git changes | An isolated desktop VS Code profile | Can you distinguish code, a diagnostic, an added line and a removed line in context? |
| Theme files and selected captures | README palette generation and the static gallery | Is a named swatch really used by this theme, and what did VS Code render? |

A reader can switch between real captures in the gallery. This keeps TextMate grammars, language servers and VS Code’s rendering out of the browser bundle. A new workbench color goes in the extension file. A changed screenshot comes from the editor. A stale palette table fails the documentation check. [Contributor guide](../CONTRIBUTING.md)

The pull request checks cover manifest identity and packaged contents as well as theme syntax. The visual guide specifies which scenes can be compared automatically and which need a person to inspect them. An editor upgrade, a different OS font rasterizer or a new language extension can change a screenshot. Keep that environment with the baseline. [Visual checks and baseline updates](VISUAL.md) · [Release and recovery](RELEASING.md)

## Four independent releases

People already have these extensions installed. Keeping the original publisher IDs, picker labels and compatible engine ranges lets each fix reach the right audience through a normal extension update. The repository’s historical tags and package manifests disagree on two versions. The release process starts with the version actually published for that ID, then packages each candidate separately. All four VSIXs installed into isolated macOS profiles and rendered TypeScript with the expected workbench colors at their original engine floors. Cute theme ran on VS Code 1.69.0, and the three dark themes ran on 1.76.0. [Baseline audit](AUDIT.md) · [Version history and install counts](IMPACT.md)

On **December 1, 2026**, the public Marketplace listings reported **2,738 cumulative installs** across the four extensions, including **2,211 for cute theme**. That count describes installs across listings. The Marketplace supplies no corresponding count of distinct or active people here. [Dated measurements and sources](IMPACT.md)

## Credits

Dani created the original extensions and their four icons, and published the themes on the Marketplace. Danica co-designed the theme that carries her name, and Dani made laurent for Laurent. The token rules also have roots in Night Owl and Bearded Theme. A Claude-assisted design pass produced the refinements and before/after evidence shown above. The later Codex-assisted work added the shared verification, packaging, gallery and documentation around those designs. [Design-pass record](REFINEMENT.md) · [Provenance and licenses](PROVENANCE.md)

## Portfolio copy

**Short description**

Four independently published VS Code themes Dani made for friends and for their own editor. Danica co-designed the grape-and-lime theme that bears her name. Explore the same code and workbench in all four, then follow a real contrast bug from a Python screenshot to the TextMate rule that caused it.

**Suggested résumé entry**

Created and published four VS Code themes for friends and my own editor, with 2,738 cumulative Marketplace installs as of December 2026. Consolidated maintenance with AI-assisted tooling for theme validation, desktop VS Code visual tests and independent VSIX packaging.

# Credits and source history

Dani made nya, danica, and laurent for friends and cute theme for their own editor. Dani published the four themes as `dani`. Danica co-designed her theme, and Dani made laurent for Laurent. The imported commits keep the original color decisions, changes requested for legibility, screenshots and packaging history from 2022–23. The 2026 design session used Claude for the visual refinements and their documentation. Codex assisted with the collection tooling, release checks, preview and portfolio materials. [Original theme histories](https://github.com/danielbuva/vscode-themes/network) · [December design notes](REFINEMENT.md)

## The rules beneath the palettes

| Theme | Documented ancestry | Package notices |
| --- | --- | --- |
| nya | Night Owl's TextMate rules and a function selector shared with Bearded Theme. Dani's plum and hot pink palette and bold keywords give the editor its identity. | [First-party MIT](../themes/nya/LICENSE) · [Upstream notices](../themes/nya/THIRD_PARTY_NOTICES.txt) |
| danica | A collaboration built from nya. The purple, lime and orange treatment preserves that syntax ancestry. | [First-party MIT](../themes/danica/LICENSE) · [Upstream notices](../themes/danica/THIRD_PARTY_NOTICES.txt) |
| laurent | Bearded Theme Vivid Purple syntax, with gray chrome and lavender taking the usual blue roles. | [First-party MIT](../themes/laurent/LICENSE) · [Upstream notice](../themes/laurent/THIRD_PARTY_NOTICES.txt) |
| cute theme | A candy-colored gray workbench with syntax rules derived from Bearded Theme Vivid Purple. The repository keeps its original swatch list. | [First-party MIT](../themes/cute-theme/LICENSE) · [Original color library](../themes/cute-theme/colors.json) · [Upstream notice](../themes/cute-theme/THIRD_PARTY_NOTICES.txt) |

Sarah Drasner's Night Owl carried a 2018 MIT notice in the revision available when nya was created in March 2023. The February 2023 reference copy of Bearded Theme in cute theme's history has the same parsed TextMate rule array and semantic token map as the November 2022 upstream Vivid Purple file. Its upstream MIT notice names BeardedBear (2021). Bearded Theme changed its license to GPL in April 2023, after these theme imports. Each VSIX carries the historical notice for the portions it incorporates. Check the license on the specific revision before importing upstream changes. [Night Owl source and license](https://github.com/sdras/night-owl-vscode-theme/tree/0c184f8def682dae19234eea58f0a3cae14b9c8e) · [Historical Vivid Purple source](https://github.com/BeardedBear/bearded-theme/blob/557e89c1e12ce44e4c275ca963d9945a82ecab0c/themes/bearded-theme-vivid-purple.json) · [Historical license](https://github.com/BeardedBear/bearded-theme/blob/557e89c1e12ce44e4c275ca963d9945a82ecab0c/LICENSE) · [License change](https://github.com/BeardedBear/bearded-theme/commit/ac4b0dddc61d54e4a432453acf82653969679637) · [Imported reference](https://github.com/danielbuva/vscode-themes/commit/f5b44fa)

## Artwork and project licensing

On December 1, 2026, Dani chose MIT for their own contributions to cute theme and the shared tooling and documentation. The three older first-party MIT notices in nya, danica and laurent date to 2023. The new grants cover Dani's own contributions. Upstream code carries its respective notices, and bundled artwork retains its existing rights. [Shared tooling and documentation](../LICENSE) · [Cute theme license](../themes/cute-theme/LICENSE)

Cute theme's original repository and published 0.0.1 VSIX had no first-party license. That archive contained a README, changelog, manifest and theme JSON. The 2026 grant accompanies the new candidate package. [Original cute-theme repository](https://github.com/danielbuva/cute-theme) · [Published archive](https://dani.gallerycdn.vsassets.io/extensions/dani/cute-theme-hi/0.0.1/1659419576506/Microsoft.VisualStudio.Services.VSIXPackage)

Dani created all four extension icons and confirmed their authorship on December 1, 2026. The pink circle (`pink.png`), grapes (`grape.png`) and portrait (`lohan.png`) appear in the original theme histories. The pixel heart (`heart.png`) first appears in the shared repository in 2026. The gallery uses scaled copies of Dani's icons. Separate reuse terms for the artwork have not been specified. [Original artwork](https://github.com/danielbuva/vscode-themes/tree/862f21c/themes)

The workbench captures show VS Code running the project’s fixtures. The gallery lettering uses Schoolbell (Font Diner, Apache 2.0) and Freckle Face (Brian J. Bonislawsky, SIL Open Font License). [Capture conditions](VISUAL.md) · [Schoolbell license](../site/fonts/Schoolbell-LICENSE.txt) · [Freckle Face license](../site/fonts/FreckleFace-OFL.txt)

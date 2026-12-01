# Collection audit · December 1, 2026

The shared repository began with four independently published extensions. The imported histories include the first gray-editor theme, the pink selection and keyword changes, and the Danica visibility fixes. All four November 2026 GitHub release tags point to the same import commit, `862f21c`. They identify mirrored Marketplace releases. Two manifests at that commit differ from the published versions.

| Extension | Manifest at import | Public version on audit date | Declared VS Code engine | Theme base |
| --- | --- | --- | --- | --- |
| dani.nya | 0.3.1 | 0.4.0 | ^1.76.0 | vs-dark |
| dani.danica | 0.0.3 | 0.0.3 | ^1.76.0 | vs-dark |
| dani.laurent | 0.0.1 | 0.0.2 | ^1.76.0 | vs-dark |
| dani.cute-theme-hi | 0.0.1 | 0.0.1 | ^1.69.0 | hc-light |

The original manifests each contribute a single color theme. Each has its own icon artwork, README, changelog and screenshot. Cute theme's heart was present on disk without an icon entry in its manifest. Three directories contain an explicit MIT license. The provenance record covers the historical dependencies, notices and remaining rights questions. [Imported repository](https://github.com/danielbuva/vscode-themes/tree/862f21c) · [Mirrored releases](https://github.com/danielbuva/vscode-themes/releases) · [Marketplace measurements](IMPACT.md) · [Provenance](PROVENANCE.md)

## Work already in the checkout

The design session had edited all four theme files, recorded each palette and its history, added language fixtures, and captured 27 scenes per theme. It also supplied JSONC checking and formatting, Playwright automation for desktop VS Code, a before/after comparison tool and 24 smaller comparison images. The first commit on the modernization branch preserves that working tree, including the removal of an unused Bearded experiment. Its theme files are the design reference for subsequent work. [Refinement record](REFINEMENT.md)

## Engineering gaps at intake

- The checker could skip supported-color validation when a local macOS app was unavailable. It had no automated failure-case tests, identity checks or package inspection.
- The design session compared before/after renders. The repository needed a repeatable regression gate, an explicit baseline update procedure and verification of the packaged extensions.
- The extension folders contained generator instructions and per-extension packaging exclusions. There was no root build for independently installable artifacts, PR workflow, or release recovery procedure.
- The public README linked the four listings and showed separate original screenshots. The working copy added design notes, while the public project still lacked a cross-theme explorer, dated adoption evidence and an engineering case study.
- The historical license text varies across the four packages. Design notes recorded the upstream influences. Redistributable notices and artwork provenance needed an explicit review before a future release.

The review retained the published extension IDs, theme-picker labels, inherited workbench bases and declared engine floors. These determine what existing installations can upgrade to and how users' saved theme selections resolve.

## Compatibility check after packaging

On December 1, all four candidate VSIXs installed in empty macOS arm64 profiles and rendered the TypeScript fixture in the minimum stable version declared by their manifest. The probe checks the real workbench's editor foreground, background and status bar colors and verifies that several syntax colors reached the rendered code. These results cover the fixture and sampled surfaces. Later VS Code releases added more workbench color IDs than the older editors can display.

To repeat with a matching desktop download, set `VSCODE_CLI` to its `bin/code` launcher and `VSCODE_BIN` to its Electron executable. Run `node tools/floor-smoke.mjs 1.69.0 --package` for cute theme or substitute `1.76.0` for the other three. On Ubuntu x64 the CI wrapper downloads and checksum-verifies the editor, then runs the probe under Xvfb. [Minimum-version probe](../tools/floor-smoke.mjs) · [Linux runner](../tools/test-floor-ci.sh)

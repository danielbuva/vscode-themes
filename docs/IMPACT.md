# Marketplace record

<!-- marketplace:start -->
On **2026-12-01 UTC**, the 4 listings reported **2,738 cumulative installs** in total.

| Extension | Installs | Average stars | Ratings | Reviews | Highest stable version | VS Code engine |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| [dani.cute-theme-hi](https://marketplace.visualstudio.com/items?itemName=dani.cute-theme-hi) | 2,211 | — | 0 | [0](https://marketplace.visualstudio.com/_apis/public/gallery/publishers/dani/extensions/cute-theme-hi/reviews?api-version=7.2-preview.1) | 0.0.1 | `^1.69.0` |
| [dani.danica](https://marketplace.visualstudio.com/items?itemName=dani.danica) | 118 | — | 0 | [0](https://marketplace.visualstudio.com/_apis/public/gallery/publishers/dani/extensions/danica/reviews?api-version=7.2-preview.1) | 0.0.3 | `^1.76.0` |
| [dani.laurent](https://marketplace.visualstudio.com/items?itemName=dani.laurent) | 57 | — | 0 | [0](https://marketplace.visualstudio.com/_apis/public/gallery/publishers/dani/extensions/laurent/reviews?api-version=7.2-preview.1) | 0.0.2 | `^1.76.0` |
| [dani.nya](https://marketplace.visualstudio.com/items?itemName=dani.nya) | 352 | — | 0 | [0](https://marketplace.visualstudio.com/_apis/public/gallery/publishers/dani/extensions/nya/reviews?api-version=7.2-preview.1) | 0.4.0 | `^1.76.0` |
<!-- marketplace:end -->

The Gallery's `install` field counts installations over time. These figures cannot measure how many people use a theme today, or how many installed several of the four. A dash in the stars column means the Gallery supplied no arithmetic average. Its separate `weightedRating` statistic is a ranking signal and is excluded.

## Release history

The [snapshot](marketplace.json) records the Gallery's first publication date and every returned version with its `lastUpdated` timestamp (UTC). Dates and version order can differ. For example, nya 0.3.1 was updated on March 12, 2023, two days after 0.4.0. Use the highest published stable version when preparing an upgrade. The four `*-v*` tags at the 2026 repository import identify those published version numbers. The source commit at those tags contained older manifest versions for nya and laurent.

### What was in the published packages

On December 1, 2026, we compared the theme definitions inside all four public VSIX archives with the repository at `862f21c`, parsing JSONC before comparison. The definitions for nya 0.4.0, danica 0.0.3 and laurent 0.0.2 matched the repository. The published cute theme 0.0.1 instead matched its first August 2022 commit, with 68 TextMate rules and no explicit semantic token map. Its February 2023 changes had reached the repository only. The before/after refinement captures use that later repository baseline. All four published manifests have the same publisher, extension name, theme label, workbench base and engine range as the corresponding theme at import. [August 2022 source](https://github.com/danielbuva/vscode-themes/commit/d5538a0) · [February 2023 edits](https://github.com/danielbuva/vscode-themes/commit/f1e973f) · [Repository baseline](https://github.com/danielbuva/vscode-themes/tree/862f21c/themes)

## External feedback

On December 1, 2026, the Marketplace review endpoints returned empty lists for all four extensions. The public issue trackers for the collection and the four original repositories had no open or closed user issues. These checks cover those channels only. [Collection](https://github.com/danielbuva/vscode-themes/issues?q=is%3Aissue) · [nya](https://github.com/danielbuva/nya/issues?q=is%3Aissue) · [danica](https://github.com/danielbuva/danica/issues?q=is%3Aissue) · [laurent](https://github.com/danielbuva/laurent/issues?q=is%3Aissue) · [cute theme](https://github.com/danielbuva/cute-theme/issues?q=is%3Aissue)

## Refresh the figures

Run `node tools/marketplace.mjs --refresh` at the repository root. The script needs Node and an internet connection. It reads the public Gallery, reviews endpoint and, when needed, the rating count on the listing. It saves a compact JSON snapshot and updates the dated table above. Review and commit both files together. Use `node tools/marketplace.mjs --check` to verify the table offline. The public figures are sampled on demand. [Gallery query](https://marketplace.visualstudio.com/_apis/public/gallery/extensionquery) · [Query implementation](../tools/marketplace.mjs)

## Open VSX

On December 1, 2026, the registry returned HTTP 404 for the `dani` namespace and each of the four extension IDs. Marketplace ownership alone doesn't establish control there. A maintainer who wants this channel would need to sign the Eclipse publisher agreement, confirm redistribution rights for each package, create the namespace and request verified ownership. They'd also need to publish each approved VSIX and check new releases and support requests in both registries. There is currently no Open VSX release job. [Namespace lookup](https://open-vsx.org/api/dani) · [Publisher guide](https://open-vsx.org/publish) · [Namespace ownership](https://github.com/eclipse-openvsx/openvsx/wiki/Namespace-Access) · [Publisher agreement](https://open-vsx.org/publisher-agreement-v1.1)

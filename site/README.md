# Editor wardrobe

The gallery shows screenshots of real VS Code windows. Every theme has the same workspace, languages and scenes. Open any image at full size to read the code or inspect the token details. Theme and comparison choices live in the URL, so a particular view can be shared.

## Build and inspect

```sh
npm ci
npm run preview:build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/preview
```

Open [the local gallery](http://localhost:8000/). The build replaces only `dist/preview/`. Its HTML, images, typeface and JavaScript are self-contained. The browser fetches the selected captures as needed. A clean build requires Node and the root dev dependencies. Git supplies the source revision for the case study link when available.

The browser smoke test starts its own loopback server under a project subpath. It loads every theme and scene, checks Marketplace links, page history, keyboard selection and layout widths from 320 to 1366 CSS pixels. Supply a Chromium executable with `CHROMIUM_BIN`, or install the browser for the locked Playwright version once.

```sh
npx playwright-core install chromium
npm run preview:build
npm run test:preview
```

## Changing the collection

- **Theme colors and labels** come from each extension’s manifest and the JSONC file it contributes. The palette shows explicit editor and cursor colors plus the foreground for four exact base TextMate selectors. More specific scopes, semantic tokens and user settings can change the foreground of individual words. Inspect the semantic token scene for one actual resolved example.
- **Original artwork** lives in each extension package. The gallery uses 128-pixel derivatives. The overview image in each extension’s `screenshots/` directory is shared by its README, VSIX and gallery.
- **Gallery copy and scene choices** live in [catalog.mjs](catalog.mjs). Add a description when adding a theme. Choose existing capture scene IDs or implement the new scene in the harness. Add any new shared palette roles in [the build script](../tools/build-preview.mjs).
- **Images** come from the pinned VS Code harness. The [capture record](captures.json) records the renderer, picker entry, SHA-256 of each theme and fixture input, and checksums of the optimized assets. The build rejects changed or missing inputs and images. When the design or fixtures change, refresh the affected captures and inspect them before committing. Review the footer’s release status when updating the published editions.

## Regenerating the gallery images

Run a capture on the reference machine with Git, the pinned editor, and the root dependencies. Use a fresh output directory. The WebP command-line encoder (`cwebp`) is required only when importing images. The initial gallery was encoded with libwebp 1.6.0 in lossless mode. A different encoder can produce different bytes for the same pixels. Review visual changes in the editor and commit refreshed checksums alongside the images. [Renderer settings and baseline review](../docs/VISUAL.md)

```sh
npm run shots -- --out shots/gallery-review
npm run preview:assets -- --from shots/gallery-review
npm run preview:build
npm run test:preview
```

For one theme, add `--themes nya` to the capture command and `--theme nya` to the import. When using the faster `--scenes` option, include every scene in the catalog for the selected theme. The importer checks current file hashes against the capture’s `inputs.json`, encodes all selected files in a temporary directory, then replaces the tracked assets. Compare the rendered workbench before accepting changes. The Chromium smoke test checks the gallery’s behavior. The separate visual regression gate covers the actual editor’s colors and raster output.

GitHub Pages serves a static build with its source revision recorded. [Deployment and rollback](../docs/HOSTING.md)

The homemade theme book uses Schoolbell by Font Diner and Freckle Face by Brian J. Bonislawsky. The crayon computer illustration was generated for this gallery during the AI-assisted modernization. Dani created the four original extension icons. [Schoolbell source](https://github.com/google/fonts/tree/main/apache/schoolbell) · [Apache license](fonts/Schoolbell-LICENSE.txt) · [Freckle Face source](https://github.com/google/fonts/tree/main/ofl/freckleface) · [SIL Open Font License](fonts/FreckleFace-OFL.txt)

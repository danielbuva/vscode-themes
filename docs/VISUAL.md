# Looking at the themes in VS Code

`npm run visual` opens each extension in a fresh Extension Development Host, inspects a TypeScript parameter and compares the result with the small files in [visual-baselines](visual-baselines). The themed window, its Git repository and its settings are disposable. Your usual profile and installed extensions stay separate.

## Running it

Install the root development dependencies with `npm ci`. Use the desktop **VS Code 1.148.0** build at commit `661626d0e72f97806550790a98fb87116c9db825`. Download the pinned build for [Apple silicon](https://update.code.visualstudio.com/1.148.0/darwin-arm64/stable) or [Linux x64](https://update.code.visualstudio.com/1.148.0/linux-x64/stable). Set `VSCODE_BIN` to the actual Electron executable, as in the macOS example below.

```sh
export VSCODE_BIN="/Applications/vscode.app/Contents/MacOS/Code"
npm run visual
```

On Linux, point the variable at the unpacked `VSCode-linux-x64/code` binary and use a display or `xvfb-run -a -s "-screen 0 1600x1000x24" npm run visual`. Install Git and DejaVu Sans Mono. The [verification workflow](../.github/workflows/verify.yml) pins the Linux archive and checks its SHA-256. GitHub's Ubuntu runners need the unpacked editor’s sandbox helper to have the same owner and mode as a system installation. The workflow applies those settings to Microsoft's verified archive. If Electron exits before opening a window, set `DEBUG=pw:browser` to see its startup log. [VS Code's Linux sandbox instructions](https://code.visualstudio.com/docs/setup/portable#_linux)

The desktop test harness uses POSIX tools. The extension packages themselves are platform-independent.

## Reading the result

- **Resolved colors.** The harness waits for the source theme’s editor background and for the built-in token inspector to identify `swatch` in `add(swatch: T)` as a semantic `parameter`. It reads the painted identifier’s foreground, the colors and font styles of the `enum Mood` declaration and eight resolved workbench CSS variables. Reading the editor catches a selector that parses correctly but loses to a more specific rule or a semantic override. These exact values are compared on both supported test platforms. The full inspector is saved as `semantic.png`. [VS Code’s semantic highlighting guide](https://code.visualstudio.com/api/language-extensions/semantic-highlight-guide)
- **Pixels.** On a matching [reference renderer](visual-baselines/renderer.json), a 590 × 126 CSS-pixel crop of the actual TypeScript editor must match its baseline exactly. It starts at `enum Mood` and includes both enum members and the fixture’s changed constant. The region avoids the cursor, menus, clock, scrollbars and shell. A failure writes `pixel-diff.png` with changed pixels in pink. Use `npm run visual -- --require-pixels` when a matching renderer is required.
- **Environment.** The reference uses macOS 26.6.2 on arm64, the system Menlo font (hash recorded), a 1440 × 900 window, CSS scale 1, software rendering, English UI, a 14 px editor font and 21 px line height. All third-party language extensions are absent. Other machines run the resolved-color gate and report that their rasterizer differs. A full-window diff across operating systems would also measure system typography, title bars and compositor behavior.

## Workbench and language gallery

```sh
npm run shots -- --out shots/review
npm run shots -- --themes nya --scenes overview,semantic,terminal,palette,search,diff,settings --out shots/review
node tools/compare.mjs --before shots/previous --after shots/review
```

Open `shots/compare.html` locally and click a thumbnail for its full-resolution capture. The complete suite contains 28 scenes per theme. It covers built-in grammars in 16 source files, the Explorer, tabs, one deliberate TypeScript error in Problems, integrated-terminal ANSI colors, command palette, search, Git decorations and a two-pane diff, settings, selection, hover, suggestions, peek, Markdown preview and the semantic inspector. Some files share language families. A Python or Rust screenshot demonstrates the shipped grammar, without third-party language servers.

Each theme directory contains renderer metadata, source and fixture SHA-256 hashes, and full-size PNGs. Use a fresh output directory after changing inputs. The full-window scenes are intended for visual review. Window focus, Git activity and terminal state can introduce movement outside the gated crop. A repeat run of the four reference crops on macOS changed zero pixels. The resolved colors and styles also matched on Ubuntu 24.04 arm64 with Xvfb. The unit suite independently alters one pixel and one parameter color to exercise both failure paths. The [refinement contact sheets](comparisons) also preserve comparisons from the earlier design session.

## Accepting a change

1. Render to a new directory. Inspect its full-size workbench scenes, `semantic.png`, the crop and `resolved.json`. Check each changed color or glyph against the intended design.
2. Compare against the current baseline with `node tools/visual.mjs --from shots/review --require-pixels`. The command reports the specific failing color, font style or pixel count.
3. On the reference renderer, run `node tools/visual.mjs --from shots/review --accept` to accept those reviewed images and colors. Alternatively, `npm run visual:update` makes a fresh capture and updates the baselines. Review the Git diff before committing.
4. Run `npm run visual -- --require-pixels` in a new session and commit the baselines beside the design change. For an editor or OS upgrade, review new full scenes before updating the renderer record and CI download pin. Record which environments were exercised.

For a historical comparison, pass `--root /path/to/older/checkout` to `npm run shots --`. It loads the historical theme with the **current** harness and fixtures, so the result isolates changes to the theme.

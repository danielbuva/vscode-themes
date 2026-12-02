# Refinement notes (2026-12)

These notes cover a restoration pass over all four themes. Each theme was
refined toward its original intent, not redesigned. Theme names, labels,
extension ids and versions are unchanged.

Every screenshot here was rendered in VS Code 1.148 (macOS) with
`tools/shoot.mjs`. Before and after runs used identical settings, fonts,
window size and fixtures. In `comparisons/`, each image shows **before on
the left and after on the right**. To regenerate the full set (27 scenes per
theme) and a side-by-side page, run:

```bash
npm install
git worktree add ../themes-before <older commit>
node tools/shoot.mjs --root ../themes-before --out shots/before
node tools/shoot.mjs --out shots/after
node tools/compare.mjs     # writes shots/compare.html
```

## How it was done

1. **Baseline.** The original files were rendered before any change.
2. **Cleanup only.** Dead rules (identical selectors overridden later), invalid
   `false` values, duplicate scopes and commented-out experiments were removed,
   and every file was moved into one grouped layout (`tools/format.mjs`). All
   104 screenshots were then compared pixel by pixel with the baseline. The only
   differences were terminal timestamps, a fading scrollbar, and one stray
   keystroke in the baseline run, so the cleanup changed nothing visible.
3. **Refinement.** The design changes below were applied, rendered, and
   inspected side by side.

## What changed and why

### Across the board

- **VS Code defaults leaking in.** Unset keys let stock blue and gray show up in
  focus outlines, progress bars, inlay hints, dropdowns, menus, keybinding
  labels, symbol icons, the source control graph, info squiggles and, most
  visibly, the terminal. Each theme now sets these from its own palette.
- **Git colors agree everywhere.** The file tree, gutter, minimap, graph and
  diff editor use the same mapping that each theme had already chosen for its
  file tree.

### nya

- Badge numbers, button labels and quick-open matches were pink on pink
  (contrast 1.1). They are now pink-white `#fff0f6`.
- The terminal palette is built from nya's pinks and lavenders, plus soft
  pastel green and cyan so `git diff` and test output stay readable.
- The selection was fainter than the pink line highlight, and an inactive
  selection was *stronger* than an active one. The 2023 lavender hue is kept
  and the opacities are corrected.
- Night Owl leftovers (cream JSON strings, green markdown links, the gray-blue
  active tab, the brown suggest widget, gray title border) now use nya colors.
- Comments are lifted from contrast 1.5 to 2.1 and keep their magenta hue.

### danica

- Removed diff text and merge markers were near-black on grape and could not be
  seen. A hue shift from nya caused this, the same kind of problem as the 2023
  "change error colors for visibility" fix. They now use orange (danica's error
  color) and lime.
- Comments (1.3 → 1.8), keywords (1.6 → 2.1) and line numbers are slightly
  lighter. The dark-grape structure still recedes, and names still glow.
- Quick-open matches used a purple *darker* than the surrounding text. They are
  now bright lilac. Badge text is dark on orange. The button hover is purple
  instead of orange, because no label color could read on both (see below).
- The terminal has a grape, lime and lilac palette.

### laurent

- The last traces of blue (info squiggles, symbol icons, the graph) are now
  lavender, as the "minus blue" rule asks.
- Terminal black was the background color (invisible), and bright black was
  lavender. They are now `#383840` and `#6f6f6f`.
- The active line number uses the accent gray. Inactive tabs in an unfocused
  group no longer outshine those in the focused group.
- Lua files were colored entirely as punctuation (inherited from Bearded). Fixed.

### cute theme

- **Plain text was `#cbcbcb` on the `#cecece` editor** (contrast 1.03),
  inherited from a dark theme. Python, C/C++, Rust and Go identifiers were close
  to invisible. Plain text now uses the theme's own mauve text color `#786078`.
- Errors were translucent green, warnings gray, and deleted files and lines
  green. This contradicted the theme's own diff syntax (green added, red
  deleted). Errors and deletions now use the theme's red, warnings its orange,
  and info its activity-bar blue.
- The active line number (pale pink), the focused list item, the selected
  suggestion and keyboard focus (a transparent outline) could not be seen. They
  now use pink `#db58a7`, from the original color library, and navy `#304860`.
- Selection uses the library's rose `#d5a5b3`, so it shows on gray.
- The bright-on-gray syntax colors were **intentionally left as they are**,
  including their low contrast.
- The unused Bearded copy (`test theme`) and a broken prettier config that
  pointed at another project's Tailwind setup were removed.

## Open decisions and limitations

- **cute theme's syntax contrast.** Functions (`#28a9ff`), keywords
  (`#e88233`) and decorators (`#e66dff`) sit at contrast 1.6–1.8 on the gray
  editor. That is the theme's look, so it was kept. Darkening those hues would
  read better, but the theme would lose its brightness.
- **danica's button hover.** The orange hover was swapped for a deeper purple,
  because the light button label disappears on orange. Use a dark label instead
  if the orange hover matters more.
- **nya's hot-pink workbench text** (`foreground: #f5007b`) colors setting
  descriptions and other secondary text. It is loud but readable, and it's very
  nya, so it stays.
- **Terminal pastels in nya and danica** (green and cyan) are new colors. They
  are needed for terminal output to stay readable, and they are kept soft so
  they don't compete with the pinks and purples.
- **Comment and keyword lifts** in nya and danica are small judgment calls.
  They can be reverted in one line each if the original whisper is preferred.
- **Not visually verified:** notebooks, the debugger (toolbar, breakpoints,
  variables), merge conflict editors, and languages with semantic highlighting
  from extensions that were not installed (Python, C++, Rust semantic tokens).
  Those surfaces got no targeted changes beyond the shared defaults above.
- The README screenshots are the original ones and were not replaced.
- The screenshots in this pass come from macOS. The originals came from Windows.

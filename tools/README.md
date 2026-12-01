# tools

Small scripts for maintaining the themes. Each theme is still a plain, hand-edited
JSONC file in `themes/<name>/themes/`. Nothing is generated from a shared palette,
because the themes don't share structure on purpose.

```bash
npm install          # playwright-core and jsonc-parser
npm run check        # validate every theme (add -- --contrast for a contrast table)
node tools/format.mjs  # rewrite theme files in the shared layout (formatting only)
npm run shots        # render every theme in VS Code and save screenshots to shots/current
```

## check.mjs

Parses each theme as JSONC and reports:

- syntax errors and duplicate keys;
- color values that are not `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`;
- workbench color ids that the installed VS Code does not know. Ids are read
  from `/Applications/vscode.app` by default; set `VSCODE_APP` to use another install;
- token rules whose `foreground` or `fontStyle` is completely overridden by a
  later rule with the identical selector. For equal selectors TextMate uses the
  last rule, so the earlier one is dead code.

`--contrast` lists every syntax color with its contrast ratio on the editor
background, compositing transparent colors first.

## format.mjs

Groups workbench colors by area (with a comment per group) and sorts them
inside each group. It keeps token rules in their original order, because order
decides precedence, and lowercases hex values. Run it after editing a theme.

## shoot.mjs

Launches the real VS Code with Playwright, once per theme. Each run gets a
fresh profile, an empty extensions folder, identical settings (Menlo 14/21,
1440×900 window) and a throwaway git copy of `fixtures/` that has a modified,
an untracked and a deleted file. It then captures the same scenes for every
theme: the workbench overview, terminal ANSI colors, the command palette,
search, the diff editor, hover, suggestions, peek, multi-selection, settings,
markdown preview, and one editor per fixture language.

```bash
node tools/shoot.mjs --themes nya,laurent --scenes overview,terminal --out shots/try
node tools/shoot.mjs --root path/with/themes --out shots/before   # e.g. an older checkout
node tools/compare.mjs --before shots/before --after shots/after # side-by-side HTML
```

The window appears on screen while it runs. Terminal timestamps and git
"x minutes ago" labels differ between runs, so compare those scenes by eye.

Requires macOS with VS Code at `/Applications/vscode.app`. Set `VSCODE_BIN` to
point at another VS Code executable.

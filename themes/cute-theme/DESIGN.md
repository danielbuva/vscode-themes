# cute theme: design notes

Dani made this first theme for their own editor. Bright candy colors sit on a
soft gray background inside a chunky retro frame. It has a dark gray activity bar with blue icons and a gold
inactive state, a green tab strip with a butter-yellow active tab, a mauve
title bar and a black status bar. It is built on VS Code's *high-contrast
light* base (`uiTheme: hc-light`), which is part of its character. That base
is why it has crisp outlines and no shadows.

## palette

`colors.json` is the original color library.

| role | color | used for |
| --- | --- | --- |
| soft gray (editor) | `#cecece` | editor |
| frame grays | `#a8a8a8` `#c0c0c0` `#d8d8d8` `#606060` | side bar and widgets, hover, guides, activity bar and terminal |
| mauve | `#786078` | text, cursor, base code |
| navy / slate | `#304860` `#306060` `#798ea1` | focus, highlights, links, section headers |
| title rose | `#b68390` | title bar, modified lines |
| pinks | `#ee46e0` `#ff478d` `#db58a7` `#d5a5b3` `#f0d8d8` | variables, active line number, selection and inputs, untracked files |
| tabs | `#609e7c` `#f6d691` | inactive and active tabs |
| syntax brights | `#e88233` `#0431fa` `#28a9ff` `#a95eff` `#ff7135` `#e66dff` | keywords, storage, functions, types, properties, decorators |
| green / red | `#609e7c` `#d62c2c` | strings and additions; constants, errors and deletions |
| other accents | `#478ecf` `#c1a530` `#ff0000` | activity icons and info, inactive icons, active indicator |

The low contrast of the bright syntax colors on gray is intentional and has
been kept. Changes were limited to states that had disappeared completely:
plain text in `#cbcbcb`, an invisible active line number, an invisible focused
list item, invisible keyboard focus, and green errors and deletions.

## origins

The syntax rules come from Bearded Theme Vivid Purple. Until 2026 a copy of it
sat in this folder as `test theme-color-theme.json`, and it remains in the git
history. The frame colors come from a retro gray palette.

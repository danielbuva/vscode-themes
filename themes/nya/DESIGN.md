# nya: design notes

A pink theme Dani made for friends. The editor is a deep plum, the chrome is hot
pink, and code is mostly soft pinks set apart by **bold** keywords rather than
by many different hues. Purple and lavender are the only other colors that
appear often.

## palette

| role | color | used for |
| --- | --- | --- |
| plum (background) | `#28011e` | editor, side bar, panel, activity bar |
| deep plum | `#190115` `#0f000e` | inactive tabs, inactive title bar |
| raised plum | `#410b3b` `#3c0b36` `#32112c` | widgets, inputs, title bar, menus |
| hot pink (accent) | `#d421a7` | status bar, selection in lists, cursor, borders (`#d421a744`) |
| magenta | `#8c036a` `#ff29f1` `#ff05bc` | buttons; function names; numbers and booleans |
| soft pinks (code) | `#ffbdfe` `#fdc2ff` `#f7a6f0` `#f599ff` `#f7b6c2` | plain text, strings, keywords, classes and attributes |
| rose | `#ce5171` | tag punctuation, markdown text, UI accents |
| mauve | `#975e90` `#bb77af` | secondary UI text, placeholders |
| lavender | `#ac80db` `#c792ea` `#d29ffc` `#7e57c2` | properties, types, selection |
| pink-white | `#fff0f6` | text on pink surfaces, active tab |
| whisper | `#8b0469` `#5a0244` | comments, line numbers |
| red / amber | `#ef5350` `#ffca28` | errors, warnings |

Git changes keep the theme's own mapping everywhere (file tree, gutter, graph):
modified is hot pink, added/untracked is purple `#905bbe`, deleted is red.

The terminal reuses the pinks and lavenders, and adds soft pastel green and
cyan only because a terminal needs those hues to stay recognisable.

## origins

nya started from Night Owl's token rules plus a function rule shared with
Bearded Theme. The Night Owl colors that never became pink (cream JSON
strings, green markdown links, the gray-blue active tab) have been replaced
with nya's own colors. The lavender editor selection is a deliberate nya choice
from 2023 and stays.

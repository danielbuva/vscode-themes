# danica: design notes

Dani and Danica co-designed this purple theme for Danica. It pairs a grape
background with orange and lime. It was built from nya by moving every hue to
**270°** (purple) and choosing **33°** (orange) as the accent. Danica's own
choices are what set it apart: keywords and punctuation recede into dark
grape, while names and calls light up in lime green.

## palette

| role | color | used for |
| --- | --- | --- |
| grape (background) | `#190231` | editor, side bar, panel, activity bar |
| deep grape | `#0c0118` `#07000f` | inactive tabs, inactive title bar |
| raised grape | `#250b41` `#230245` `#211131` `#140326` | widgets, buttons, menus, inputs |
| royal purple | `#330066` `#34006b` `#4d0c92` | status bar, list selection, hovers |
| orange (accent) | `#ff910a` | cursor, active line number, borders (`#ff910a44`), numbers, errors |
| lime | `#8bef3e` | variables, calls and library types; added lines in diffs |
| lilacs (code) | `#ddbdff` `#dfc2ff` `#d5b6f7` `#bea6f7` `#cc99ff` | text, strings, classes, operators |
| dark grape (structure) | `#5f2b97` `#8d50ce` | keywords, punctuation and tags |
| pink | `#f7a6f0` | untracked files, input errors |
| whisper | `#5405a9` `#420382` | comments, line numbers |

Errors are orange rather than red. That was a deliberate 2023 change "for
visibility", and removed lines in diffs now follow it.

## notes on the derivation

The header comment in the original file recorded the move from nya: background
`H315 S95 L8` became `H270 S95 L8`, the accent became hue 33, and the bracket
colors were spaced around hue 270. A few values copied straight from nya came
out as near-black on near-black (removed diff text, merge markers in the
overview ruler). These have been given visible grape, orange and lime values.

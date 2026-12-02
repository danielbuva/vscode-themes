# laurent: design notes

A vivid black theme Dani made for Laurent, minus blue. The chrome is almost colorless: near-black
surfaces, gray text and one gray accent (`#aaaaaa`). All the color goes into
the code, which uses vivid amber, pink, orange, green, teal and violet. Where a
theme would normally use blue (functions, links, info, the "blue" ANSI slot),
laurent uses lavender instead.

## palette

| role | color | used for |
| --- | --- | --- |
| blacks | `#060607` `#0f0f11` `#121214` `#141417` `#202025` | borders, chrome, panel, editor, widgets |
| grays | `#555555` `#6f6f6f` `#aaaaaa` `#afafaf` `#c8c8c8` | comments and inactive UI, disabled, accent, base code, text |
| amber | `#ffb638` | keywords and control flow, cursor, warnings, highlights |
| pink | `#ff478d` | variables |
| orange | `#ff7135` | properties, `this`, numbers, CSS values |
| green | `#42dd76` | strings, additions |
| teal | `#14e5d4` | storage (`const`, `class`, `fn`) |
| violet | `#a95eff` | types |
| lavender ("blue") | `#c19efa` | functions, tags, links, info |
| magenta | `#e66dff` | decorators, parameters, pseudo-classes |
| red | `#d62c2c` | constants, errors, deletions |

Punctuation sits at 60% gray (`#c8c8c860`) and comments are italic `#555555`, so
the vivid colors carry the structure.

## origins

laurent is a restrained rework of Bearded Theme Vivid Purple. The syntax rules
come from there, and the chrome was rebuilt in grays.

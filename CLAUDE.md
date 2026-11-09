# Tactical Card RPG V2

## Pixel art: always use the game palette

All pixel art in this project (sprites, tiles, icons, effects, UI) uses **only** the 131 colours in
`palette/palette.hex`. This applies to every new or edited image, with no exceptions for "just one" off-palette colour.

- `palette/palette.hex`: one hex colour per line, the source of truth.
- `palette/palette.gpl`: the same colours with names such as `ochre 3` or `vivid red 2` (GIMP, Aseprite, Krita).
- `palette/palette.png`: a labelled swatch sheet, one ramp per row. `palette_1px.png` is a 131×1 strip.

How to use the ramps:
- Each row is one hue-shifted ramp, ordered dark to light. Shadows lean cool (blue-violet) and highlights lean warm (yellow). Shade by stepping along a row, not by darkening or lightening a colour yourself.
- `ink` is the near-black used for outlines.
- `warm grey`, `slate`, `wood`, `sand`, `skin`, `crimson`, `rust`, `amber`, `ochre`, `olive`, `leaf`, `teal`, `sky`, `indigo`, `plum` and `rose` are the earthy base rows.
- `vivid red` and `vivid blue` are accents only: effects, damage, magic and UI highlights.
- `ochre 7` (`#ffff33`) is reserved for impact flashes.
- Keep transparent backgrounds transparent. Unit sprites rely on real alpha, so never use a key colour.
- Exempt: the foil textures `foil texture.png`, `holo.png` and `reverse holo.png`.

To bring an image onto the palette, use `palette/recolor.py`:

```
python palette/recolor.py <folder of PNGs> [--dry]
```

- The script needs pillow and numpy.
- It rewrites PNGs in place and keeps alpha.
- Distinct tones within one sprite stay distinct.
- Use `--dry` to only report.

After making or editing art, verify that every opaque pixel is in `palette.hex`.

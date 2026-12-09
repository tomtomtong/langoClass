# Third-party data and licences

## Stroke order data — animCJK

`src/data/strokes.zhHant.ts` is derived from `graphicsZhHant.txt` in the
[animCJK](https://github.com/parsimonhi/animCJK) project, built with
`build-hanzi-data.mjs`.

- Coordinates are flipped from animCJK's y-up convention to SVG's y-down
  convention at build time.
- Only medians are bundled; outlines are opt-in via `--with-outlines`.
- Licence: Arphic Public License, as distributed with animCJK. See
  `licenses/ARPHICPL.TXT` in that repository.

# Christmas rendering budget (beta 3.75.0)

Decorative canvas resolution is independent of CSS layout. Snow uses at most
1,036,800 backing pixels; fireworks use at most 2,073,600. Device pixel ratio
still improves small canvases, within these limits. Text, sprites, interaction
coordinates and particle counts retain their original geometry.

The snow-mountain shadow applies to the static SVG bands instead of their
full-size parent, which also contains moving vehicles. Christmas suspends the
hidden header plexus and restores it when leaving the season. Snow suspends its
animation callback when hidden, collapsed, disabled or under reduced motion,
and resumes through visibility, size, preference and body-class events.

## Validation

An isolated Chrome comparison using the original and updated snowfall modules
produced these backing-store sizes for the 30vh snow layer:

| CSS viewport | DPR | Before | After |
| --- | --- | --- | --- |
| 1920 × 1080 | 1 | 622,080 | 622,080 |
| 3840 × 2160 | 1 | 2,488,320 | 1,035,804 |
| 1920 × 1080 | 2 | 1,135,296 | 1,035,804 |

The 4K native-DPI case draws 58.4% fewer backing pixels, with the same 240
flakes. This measures raster size, not total GPU usage or end-to-end FPS.
An isolated complete-theme browser check also verified visible sky, scene and
hospital, the shadow's new scope, and snow cleanup on disposal. No Firebase
connection was used for these fixtures.

Run `node scripts/check-project.mjs`, the `tests/christmas-*.mjs` tests,
`node tests/plexus-season-lifecycle.mjs`, `node tests/plexus-smoke.mjs` and
`node tests/cache-versioning-smoke.mjs`.

The broader existing `theme-v2-smoke.mjs` test fails on its expectation of the
old `RESTABLECER APARIENCIA` text. Both that test and `themeModule.js` are
unchanged from the downloaded beta; the expected text is absent in the
original file as well.

To assess the actual workstation, reload the beta with cache bypass, select
Christmas and compare maximized 4K with 1080p. Pay attention to steady walking,
vehicle stops, door groups and the sun/moon turn. Hardware FPS remains to be
verified on the user's display.

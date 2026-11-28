# Tree, gifts and snowman — beta 3.88.0

The shared stage layout exposes a conservative parking envelope covering the
left-front hospital bays. Its horizontal interval runs from 16 pixels before
the hospital frame to 25% of its width plus 24 pixels. This is reserved even
when no vehicle is currently present.

The pine is shifted left with a 165-pixel buffer from the start of that
envelope, bounded by a 20-pixel screen margin. Its six stationary presents
retain their arrangement where it fits; narrower layouts distribute them in
the available left-hand space. Gift and wreath placement excludes the parking
envelope with an additional eight-pixel solid-body margin. Existing objects
are repacked with the same constraint on resize. The existing pile support,
20-object cap and expiry behavior are retained.

The three snow-wave shapes retain their shared configuration.
The snowman stands exactly at the upper/back edge of the sidewalk. Positioning
accounts for the actor stage's six-pixel floor offset and the sprite's six
transparent foot rows, so its visible base meets the pavement edge. Its fixed
sprite size is retained; it hides rather than clips when vertical space is
insufficient.

Unit tests cover the stationary presents, full-pile repacking at 768, 1000,
1300, 1920 and 3840 pixels, and throws deliberately aimed at the parking zone.
They also check exact snowman foot alignment across responsive widths. An isolated
Chrome fixture verifies all 26 gifts avoid the zone and the snowman is grounded
at the upper pavement edge at each of those widths, without Firebase data. Existing
vehicle-perspective and local intern-priority browser checks continue to pass.

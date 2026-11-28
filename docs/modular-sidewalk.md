# Hospital, vehicles and low-relief sidewalk — beta 3.84.0

The active sidewalk uses exactly three 64 × 64 pixel assets:

| Asset | Purpose |
| --- | --- |
| sidewalk-relief-yellow-v4.png | Repeated yellow-curb square |
| sidewalk-relief-blue-v4.png | Blue-curb square |
| sidewalk-relief-ramp-v4.png | Plain gray curb-cut square, without a raised or painted border |

The three squares share the same concrete pixels above the curb. They display at 40 × 40 CSS pixels. Borderless ramp tiles cover the left side of the scene up to the right purple pillar of urgencias (x = 268 / 720 of the hospital frame). Yellow curb tiles continue to the right; the two-tile blue zone remains near the main entrance, snapped to the same grid. The grid origin is the purple-pillar boundary, so tiles meet there without stretching. The sidewalk is one static background plus two static overlays, independent of viewport width; no tile nodes or animation callbacks are added when maximizing.

## Depth and movement

The sidewalk is 40 CSS pixels deep. Its front remains at the logical road line (44 pixels above the floor). The hospital uses its original 720 × 115 frame with rows 91–114 transparent; its bottom is offset so the architecture meets the back of the new pavement at height 84. The building master and its door coordinates remain intact.

The regular guides have nominal ground coordinates 54 and 70, including the scene's 6-pixel offset. Both clear the curb snow and the facade. People cross the additional depth gradually only when entering or leaving a door. The intern and RAM visitor routes follow the updated hospital geometry. Visibility checks use the raised hospital bounds, preventing overlap with clinical content.

The road's visual layer is 48 pixels high for a logical road height of 44: its upper 4 pixels overlap the sidewalk. The road layer renders above the pavement, allowing the texture's irregular snow piles to cover the curb. Vehicle lane positions remain on the existing logical street plane. The three rear snow waves remain behind the hospital and track its roof height.

## Hospital and vehicle perspective

The hospital is 25% larger than the previous responsive formula: the maximum
width grows from 720 to 900 CSS pixels. The building's facade still meets the
rear sidewalk edge. Door controls, intern routes, parking targets, pine and
snowman clearances and rear snow heights follow the same shared geometry.

Vehicles use scale 1.25 on the street and 1.10 while parked: parking reduces
their street size by 12%, leaving them large enough to partly cover the lower
facade. The existing 650 ms smooth approach/reverse transition remains. Wheels
park at height 54, ten pixels above the logical street edge, with six pixels
of clearance beyond the decorative street-snow overlap. Collision reservations
expand with the larger parked footprint. Offscreen start/end positions include
the enlarged street-scale overhang so complete vehicles enter and leave.

The isolated Chrome fixture checks all five models (ambulance, RAM, Silverado,
Civic and Jimny) in street and parked poses, including their scales, the full
wheel clearance and partial facade overlap. The enlarged hospital and sidewalk
grid are also checked at 1080p and 4K. No Firebase data is used.

## Preparation and validation

The low-relief tiles were made with built-in ImageGen using the user's pencil sketch for geometry and the hospital sprite for palette and camera. Each tile retains a 64 × 64 frame. An oblique joint suggests the top plane; a narrow highlight, a shallow colored front face and its darker underside provide low relief at display size. Shared gray concrete pixels preserve consistency across the three variants. The ramp slopes gently to street level without the colored face or raised lip. Nearest-neighbor preparation removes the generated outer frame for seamless repetition; the original sprite coordinate frames are retained.

Validation includes all Christmas behavior tests and cache-version checks. Isolated Chrome checks at 1920 × 1080 and 3840 × 2160 confirmed square assets, 40-pixel depth, the ramp boundary at the purple pillar, the shared tile grid, road-over-sidewalk layering and 4-pixel snow overlap. Fixtures use no Firebase data. The previous strip assets remain archived and are unused by the active village renderer.

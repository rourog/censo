# Purposeful movement and local right of way — beta 3.86.0

## Routes and rotation

Each pedestrian trip has a distinct origin and destination selected from the two hospital doors and the two screen edges. The destination stays fixed while the character is visible. Door exits and edge arrivals lead into that trip. Characters rotate only after disappearing through a door or completely beyond an edge, with a short 0.8–2 second interval. Pending appearances retain a character and route while waiting for a clear spawn.

Animals walk continuously toward the opposite edge and rotate only fully offscreen. Random idle pauses are removed. Existing cat interactions, unique active artwork, reduced motion and lifecycle cleanup remain supported.

## Local right of way

Interns retain priority in the vehicle queue, but do not freeze the scene. Each of the five reserves its current position and a 1.6-second swept forecast, sampled at 0.4-second intervals. Terminal door and offscreen endpoints remain in the forecast when the predicted character is already hidden, so corners do not suddenly lose protection.

Only actors near those reservations react: people use the other guide when it is free; animals step back smoothly; actors already in the occupied path move clear; approaching actors wait locally when neither bypass is safe. Unrelated actors and clear spawn points remain active. The intern clock never waits on lower-priority actors, avoiding circular waits. Reservation boxes are cached between group updates.

An already active vehicle completes its visit safely. Intern requests go ahead of waiting cars, which resume after the fifth intern returns inside. Animals still wait for vehicle visits and can clear a newly reserved bay before waiting outside it. All priority and reservation state is cleared on cancellation, hiding and disposal.

## One festive character

Festive people (Santa, Mrs. Claus, Jesus and elves) and all deer/reindeer variants share a single visible-appearance budget. Clinicians, cats and huskies are ordinary characters. Initial population is one festive guest, two clinicians and three pets. Human and animal selectors share the same eligibility check; pending human spawns recheck the budget before appearing. Separate round-robin selection keeps holiday variants rotating rather than repeatedly selecting Santa.

## Verification

Behavior tests cover stable routes, local bypass and resumption, animal bay evacuation, all four portals, special-character limits across human and animal pools, the forecast at the return-door corner, group completion and queue priority. Existing vehicle, sprite, sound, visibility and reduced-motion tests remain covered.

An isolated Chrome fixture sampled an entire intern round trip: all six ordinary actor slots changed position or appearance during the group, no ordinary/intern footprint intersections were recorded, the group completed and the queued ambulance resumed. Its independent rendered-asset count observed at most one festive person or reindeer. Fixtures use synthetic animation steps and no Firebase data.

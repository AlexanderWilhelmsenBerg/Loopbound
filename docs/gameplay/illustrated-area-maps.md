# Illustrated Act I area maps

The local maps in `src/ui/maps/areaLayouts.json` use a 36 × 24 coordinate space. `columns` changes the rendered scale, not the placement coordinates. With a new full-area illustration, set its WebP in `src/ui/art/terrain`, then align the arrival, stops, residents and any still-live props to the painting. Keep the existing region, stop and action IDs so travel, map knowledge, and old saves continue to behave the same.

A full illustration can paint ordinary trees, buildings, and paths. It must not paint a ferryman who is only there during an appointment, a clue the player has not learned, or a cart in two places. Keep those as separate props or masks that follow the existing scene state. `painted` on a prop keeps its semantic placement (such as a light) without stamping a duplicate generic prop. Only add a new state gate when the underlying game already exposes the fact.

Review both sides of each state transition in a phone-width browser: Forest Path before and after transporting Bram, Orchard Row before and after the raid, the ford before and after reading the trail, and the relay during and after its appointment. At Tower Approach, keep the gate, library and survey discoveries aligned independently; the ritual chamber uses its original map renderer and is not part of this art pass.

The 12-map pass replaces Forest Path, Ridge Beacon, Tower Approach, Old Mill, Birch Bell Relay, Slate Quarry, Charcoal Ring, and the five Orchard Chase areas. The original full-resolution art is kept separate from the compressed WebPs used by the game. Do not turn visual path bends, streams or gates into new world travel edges in an art-only change.


The exterior ward shares the painting coordinates in both Gate and Grounds. Before unweaving it has a translucent pulse; afterwards the glow is gone, the stone cuts stay faint, and the opening is clear. Reduced-motion mode keeps the sealed ward static.

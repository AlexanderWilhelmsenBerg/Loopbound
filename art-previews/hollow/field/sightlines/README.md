# Who can you see from the street?

These pairs use the same Godot camera, clock, character positions and animation time. Open a frame to see it at its native 640 × 360 resolution.

| Before | After |
| --- | --- |
| ![Diners drawn over the cottage roof](eve-before.png) | ![Cottage roof hides the far seats on the left](eve-after.png) |
| ![Kestrel appears to stand on roof shingles](smith-before.png) | ![A soft trace of Kestrel behind the smithy](smith-after.png) |
| ![The Hollow tree fades around the party](canopy-before.png) | ![The trunk stays solid over the player](canopy-after.png) |
| ![The bridge fades across the gorge](deck-before.png) | ![Only the covered part of the player softens beneath the bridge](deck-after.png) |

At the Copper Bell, look at the cottage just left of the player. The guest on the far side of the table now disappears behind the roof. At the smithy, look for the faint red scarf in the middle of the roof. At the bridge, the player’s head stays sharp above the planks.

The [render test](../../../../games/hollow/field/verify_architecture.gd) measures the change in the torso region when a single character is hidden. Poll and the companion contribute zero visible pixels behind the smithy roof. Switching the playable lead moves the soft silhouette to Wren.

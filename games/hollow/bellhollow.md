# Bellhollow on Mill Brook

This field uses the selected [village painting](../../art-source/hollow/settlements/Bellhollow.png). A pixel in that study spans 6.25 world units. Add 40 to the scaled vertical coordinate. At 9,600 × 6,480 the town occupies five times the original area. The approaches in Alder Vale meet the same coordinates at full size.

## Field contract

* Keep the mill tread parallel to the brook. The narrow bridges and southern span carry people over running water. Show daylight and moonlight on wet pixels, drifting chimney smoke, swaying boats and perspective on the timber houses.
* Every resident has a home threshold, a job, a market stop and an inn stop. Follow the clock along connected streets. Move conversation prompts and map pins with the actor. Keep Toren and Bram subject to their story conditions.
* Preserve quest outcomes, prices, returns, elapsed time and skill progress. Old saves inside the previous settlement must resume on safe ground.
* Check the mask against water and building footprints, walk every scheduled leg and every gate, and inspect the rendered town at character scale. The incremental game and Thornstock are outside this change.

## Editing the live village

[wards.json](field/residents/wards.json) records lane half-widths followed by centreline coordinates in painting pixels. Place each stop on a connected lane. The [day plan](field/residents/day.json) lists departures in local HHMM and travel speed in game units per minute. Each character’s location and walking frame come from the time of day. A saved game needs no extra moving actor state. The two quest-gated residents appear only when their story allows.

[roofs.json](field/residents/roofs.json) records each elevation as name, left, top, right, sill, eave and horizontal ridge position. The building mesh uses the original art as its UV atlas. Keep the outer edge at ground depth and shape the roof between the eave and ridge. The flues and lanterns use the same coordinates. The quay, wheel and boats retain their painted silhouettes. The moving water samples a local shallow-water grid. Foam particles use the flow direction and a per-particle phase.

Run `node scripts/hollow/bellhollow.mjs` from the repository root after updating the painting, elevations or streets. Use `--check` to compare the master, masks and flow data with the shipped files. The old brush layout and GLB remain available to the original art audit. At runtime `Town.survey` replaces the old placement coordinates while retaining the authored story verbs. Use `node scripts/hollow/vale.mjs` for changes to the outer roads. Check the three landings in both directions.

The camera uses a wider view here and the party takes proportionally longer strides. The terrain and elevation passes render at half world resolution, independent of the size of the full painting. Check frame pacing on a physical phone after changing the camera or particle density.

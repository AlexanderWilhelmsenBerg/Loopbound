# The Hollow in depth

**Earlier lighting study.** [See the new focus, shafts and water in motion](../riverlight/README.md). Compare the waterfall at the top and the dark leaves below Wren. These frames use the same Godot camera, lighting, game minute and pose. The journal, buttons and prompts are drawn after the world lighting pass.

## Cold Spring

### Original light

![Cold Spring before adding the veil of mist](spring-plain.png)

### Light mist • In the game

![The running game with pale, moving mist above the banks](spring-fog.png)

The mist drifts through the landscape in two layers. It is stronger over the river and Cold Spring and fades near the player. The colour follows the sun and moon. It fades out during close-ups. [See Cold Spring at night](night-fog.png).

### Mist and soft focus • Experiment

![The same pose with a soft focus band near the top and bottom of the frame](spring-focus.png)

The foreground leaves soften and the centre stays sharp. The waterfall also loses a few small highlights. For a close-up I would soften the nearest canopy, leaving signs, terrain edges, footprints and quest items readable. [GamingTrend’s look at Octopath Traveler](https://gamingtrend.com/news/the-definitive-edition-octopath-traveler-on-pc/) describes the foreground blur around a sharply focused play area. This test approximates the effect by screen height. It has no per-object depth information.

## High Crossing

[Original](bridge-plain.png) · [Mist](bridge-fog.png) · [Mist and focus](bridge-focus.png)

![High Crossing with the in-game mist](bridge-fog.png)

## Water

The original [terrain shader](../../../../games/hollow/field/canopy.gdshader) already separates water from land. It distorts the water within its painted banks, distinguishes rapids from pools and responds to sky light. The study informed three changes to the water pass.

1. **At the ford** paint a small flow map. Each texel encodes the direction and speed of the current, so the highlights divide around rocks and settle behind them. [Valve’s water flow presentation](https://cdn.steamstatic.com/apps/valve/2010/siggraph2010_vlachos_waterflow.pdf) illustrates the technique.
2. **At the spring** send a short ring outward from the flask when the player collects water. Keep the ripples inside the water mask. Small moving surface details can do much of the visual work, as explained in [GPU Gems, Effective Water Simulation](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models).
3. **At the falls** concentrate a small patch of foam below the impact and let it disperse downstream. Test the effect on an Android phone with the current fog and lighting.

A dynamic water simulation becomes useful if water can push a log, flood a route or carry a clue. The current quest interactions only need visible responses to contact. The [field renderer](../../../../games/hollow/field/water/current.gdshaderinc) now handles those contacts.

## Title screen

[Fresh journey](title.png) · [Existing autosave](continue.png) · [Replacement confirmation](replace.png)

# Bellhollow village map: first playable slice

This is a presentation-only (Lane B) prototype inside World after ordinary
travel to Bellhollow. Bellhollow remains one region. Selecting a marker or
list entry browses the place; choosing an action link focuses the same World
action row the player already uses. The map doesn't start actions, change
travel costs, set save flags, or model who is physically present at a site.

## Art kit

- A 144×96 logical grid renders up to 288×192 CSS pixels.
- Terrain covers the gate, lanes and square. Its three public destinations use
  distinct artwork: market awning, study hall windows and herb canopy.
- The standing character frame and palette are shared with the main sprite.
  The map places it by the entrance to signify being in Bellhollow, not at the
  currently selected stop.
- The Back Lanes, Bell Loft and Carter's Yard use separate art groups and
  controls. The existing survey milestones reveal both together, survive a
  reset, and require no new persistence fields. Public decorative cottages
  aren't interactable addresses.
- Labels and touch/keyboard controls are outside the art. The numbered list
  duplicates map selection without relying on the graphic or on color.

The district map and regional atlas are unchanged. Expand next when the
village prototype reads well on a phone; continue to keep district travel,
known landmarks and current-loop events separate. Add timed walking or NPC
schedule mechanics only as a later gameplay slice.

## Bellhollow and Forest Path errands

The market is the starting point for two optional jobs. Poll needs Bess
Orm's dry charcoal for his forge. Fresh ruts lead to her snagged cart,
while flecks of charcoal point to the sheltered load. Following the wrong
trail spends time and still teaches where to look. Bess takes the load
herself at 04:00 if the protagonist has left it on the shelf. A late visit
can still teach the landmark. A load already collected can be handed over
later. Poll shares one ration when he gets the actual sack.

Orren Pike needs the storm bell to carry along the north road. He takes
the protagonist to the loft to inspect the rope guide. The player can
rework the old wooden guide, use a piece of carried wood, or fit Poll's
quicker offcut after bringing his charcoal. Orren tests the repaired
bell and shares water from his jar. His memory of Vane is local history.

Finding the shelf and understanding the rope guide carry across loops.
The freight, the handoff and the fitted guide belong to the current loop.
The village map reflects either a walked survey or a visit to the loft
with Orren. These are optional errands alongside the rescue, authored
with the existing action, inventory, event and journal rules.

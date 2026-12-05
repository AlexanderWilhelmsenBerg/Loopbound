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

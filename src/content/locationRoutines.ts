/** Ambient prose, not an NPC schedule or source of quests. Each triplet is
 * the opening hours, the working part of the day, and the quieter later hours.
 * Times belong to the public world clock, not to any catastrophe profile. */
export const locationRoutines: Readonly<Record<string, readonly [string, string, string]>> = {
  village_bellhollow: [
    "The baker shakes yesterday’s flour out of a cloth. Across the square Sema sets his inkstone to soak.",
    "Two neighbours argue about a bent hinge over the clatter of the market.",
    "A stallholder folds an awning. At the study hall, Sema brings his work to the window to check the edges of a rubbing.",
  ],
  amulet_hollow: [
    "A wren works the wet moss. Water drips into the spring one drop at a time.",
    "Light moves across the seep. A spider has strung the gap between two reeds.",
    "Midges hang over the water. A fallen branch creaks as it cools.",
  ],
  forest_path: [
    "Fresh ant hills edge the path. A woodpigeon calls twice from the ridge.",
    "A cart has ground the fern stems into the mud. The ferns on the verge still stand.",
    "The ruts hold fog. Something small crosses the path without breaking a twig.",
  ],
  old_mill: [
    "The apprentice dusts flour from the doorstep with a broom worn down to the wire.",
    "Grain rattles into the hopper. Water still trickles through the apprentice’s narrow side run.",
    "The sacks are stacked clear of the ground. A mouse noses at a loose thread.",
  ],
  witch_clearing: [
    "A hare holds one forefoot off the ground. The witch slips a peg through the wicker gate. “Till three,” she says.",
    "The hare noses the wicker. The witch lays a clean cloth by the gate, ready to take the binding off at three in the afternoon.",
    "A washcloth dries on the sill. A brown moth is trying to get under it.",
  ],
  slate_quarry: [
    "Someone has propped the first lunch tin on a flat rock to keep it out of the wet.",
    "A stone load lands hard on the weighing slab. The assayer brushes the dust off his smaller bench.",
    "A row of empty tins waits by the bench. The pale dust has settled on every lid.",
  ],
};

export const bellhollowErrandRoutines = {
  charcoal: "Poll’s coals glow under the shutters. He draws a red hinge pin from the fire.",
  bell: "The carters know they can hear Orren’s warning from the north road. One takes his wagon off its blocks.",
};

export const pollMillScenes = {
  broken: "A grain cart leans on a block outside the mill. One wheel has split at the hub. There’s a chalk slate by the door.",
  working: "Poll has his knee against the wheel. He taps the new hub home and holds the rim up to see if it runs true.",
  mended: "Two fresh wheel tracks lead from the mill to the barn. The cart is standing level again.",
  forgeAway: "Poll’s hammer hook is empty. He’s taken his tools down to the mill.",
  scheduled: "You remember the repair slate. Poll works at the mill from 14:00 to 15:00 on Day 1.",
};

export const bessAtShelf = "Bess rolls the sack onto its seam under the alder and picks a splinter out of the wheel hub.";

export const bramRescueRoutines = {
  forest: "Toren’s cart has left two narrow tracks in the verge. A corner of the cloth he spread on the boards is caught on a thorn.",
  inTransit: "Toren’s place at the market is empty. Maren asks you to leave the lane clear. He’ll be back at his stall once Bram is in her bed.",
  bedside: "Maren has set a stool by the curtained bed. The market voices fall to a murmur near her bench.",
  charcoal: "Poll brought over a brazier, and Bess’s charcoal is heating the wash water.",
  bell: "Orren has kept a gap in the wagon lane in case Maren needs anything brought through.",
  awake: "Maren has drawn back the curtain. A pair of muddy boots is drying beside the bed.",
};

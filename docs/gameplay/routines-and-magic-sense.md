# Place routines and Magic Sense

This first slice adds ordinary lives in the background, and a reason why
magical survival is an unusual advantage for a teenager with the amulet.

## Local life

The World view shows a single, changing detail at nine places. Bellhollow's
baker, market and cobbler have their own rhythm, the mill's apprentice puts
the sacks away, and the witch turns her drying rack when she isn't talking to
the player. The Orchard and camp use facts a visitor can already observe.
The Hollow and Forest Path have their own living background even without a
person standing there. These are observations, not scheduled quest NPC
locations: no reading cost, scene interruption, or entries added to the log.

## What a fatal working teaches

Overchannel and the Hollow Firebolt drill leave strain; accumulating too
much in the same body kills. Ordinary time and travel don't clear it. The
number is physical and internal. It resets with the body, while remembered
deaths and Magic Sense persist. A failed working doesn't pay the rewards it
would have produced. Positive-strain methods wait for the character's
return on offline resume, like existing hazardous work.

A first fatal working leaves a concrete memory, not a new stat panel. Three
actual magical deaths awaken Magic Sense; further fatal experiences develop
it gradually up to the self-taught limit. Ordinary deaths don't count. Once
recognized, the character can describe whether the current feels settled,
strained, or close to turning back through them, not calculate the value.

The witch keeps her second lesson back from strangers. Ask after getting a
first Life source, learn the second scroll, and return in another loop with
Cold Spring water. She watches the protagonist let the hare lift its own
foot before demonstrating the difference between power and strain. This
route never requires a death and doesn't hand out another spell. A more practised sense, earned by more fatal workings or the lesson,
also lets the player separate the tower's old smoke from the trace of a
drain below it, discovering another place to ground a charge. This is
optional preparation: it neither opens the tower nor resolves Vane's ritual.

Standard and Short Clock retain their existing deadlines. A single
Overchannel used in the scripted rescue doesn't reach the threshold, and
two controlled draws can still fund the established force route. Broader
magic schools aren't globally retuned in this slice.

## Authoring

A method can declare one signed integer `magicInstability` grant (see the
engine validation). It resolves at successful task completion **before**
other grants. Negative values ground the current without a practice reward.
The existing fatal backfire dialogue uses the same effect so only its actual
fatal outcome awards the lesson. A rare teaching scene may author
`teachMagicSense`; teaching is not a resource pickup. Never print the
physical value, an exact margin, or the fatal cutoff in the player UI.

import type { ScrollQuestSpec } from "./scrollQuestTypes";

export const scrollQuestFirstHalf: ScrollQuestSpec[] = [
  {
    school: "life",
    referral: [{ type: "flag", flag: "trail_dressing_recipe_known", equals: true, unmetHint: "Help Maren make the ferryman’s dressing at her bench first." }],
    appointment: {
      hour: 3,
      routine: "At the third bell the witch takes off the binding and opens the pen. The hare slips back into the bracken.",
      after: "The witch has opened the pen. Hare prints lead into the bracken. The binding lies on her workcloth.",
    },
    site: { id: "witch_clearing", displayName: "Witch's Clearing", description: "Root markers lead to a low hut. A wicker pen stands against its wall, beside a stool and a folded workcloth.", parent: "forest_path", x: 973, y: 340 },
    intro: { regionId: "village_bellhollow", title: "Ask Maren about the roots tied with green thread", description: "Maren watches you fold a scrap of linen the way you learned at her bench. She slides her basket over. Inside, a root is tied with green thread. The woman who set her wrist has asked for another pair of steady hands.", label: "Show Maren the fold and ask who needs a hand", memory: "Maren called the witch’s work Life. Follow green thread where Forest Path forks. The witch keeps a hut in the clearing beyond it." },
    observe: { regionId: "witch_clearing", title: "Examine the hare’s binding with the witch", description: "The witch sets two roots from the hare’s last dressing across your wrist. Feel which one lifts against your skin when she takes her fingers away.", label: "Feel which root follows your pulse", memory: "The bend in the root that lay against the hare’s foot fits my wrist. It lifts with each beat. The other moves with the witch’s fingers. I can lift a live pulse-root from the sheltered bank above the Hollow spring and bring it straight here.", seconds: 2100 },
    gather: { regionId: "amulet_hollow", title: "Lift a fresh pulse-root at the spring", description: "You know the sheltered bank. Lift a live root with wet soil around it so it stays pliable until the witch uses it.", label: "Lift the root with its soil", memory: "", seconds: 600 },
    trial: { regionId: "witch_clearing", title: "Help the witch test the hare's bindings", description: "Set the new root beside the injured foot and choose which thread to follow. Give the hare room to pull away. Let go if the pull stays in your hand.", label: "Follow the thread that pulses with the hare", memory: "You followed the hare's pulse until it stood on both feet. The witch took her hand away as soon as it could stand and showed you the first Life scroll. With practical Life and another live root, you can see what happens when the binding slackens.", seconds: 2700 },
    reward: { regionId: "witch_clearing", title: "Read the living thread", description: "Let the hare bear its own weight while you ease the knot. Watch what keeps pulsing as the thread goes slack.", label: "Follow the living return path", memory: "The pulse stayed with the hare even after the witch slackened the knot. Her second scroll shows how to tell a living subject's pulse from a binding around it.", seconds: 2700 },
  },
  {
    school: "evocation",
    appointment: {
      hour: 3,
      routine: "At the third bell the watchkeeper takes his lantern down to guide the first carts around the blind bend.",
      after: "The watchkeeper’s lantern is down on the cart road. His post on the wall is empty, so there is nobody to signal back during a test.",
    },
    site: { id: "ridge_beacon", displayName: "Ridge Beacon", description: "A shuttered lamp above the trees. The north vane is clean; its neighbour is black with old smoke.", parent: "forest_path", x: 870, y: 68 },
    intro: { regionId: "village_bellhollow", title: "Ask about the dark ridge beacon", description: "A carter draws a bend in the dust with the butt of her whip. Since the beacon failed, she has had to wait for the watchkeeper to bring his hand-lantern down to the road.", label: "Ask why the signal stopped", memory: "Take the ridge track off Forest Path. The lamp stands on the wall overlooking the cart road. Its service slate hangs below it." },
    observe: { regionId: "ridge_beacon", title: "See why the beacon goes dark", description: "Spent glass sits under the lamp beside the service slate. Compare the blackened vane with the arrows. The last entry on the slate lists the spare panes and the watchkeeper’s cart-road round.", label: "Trace the scorch marks and check the road", memory: "The scorch runs from the cracked glass to the soot-black vane. A service arrow points to the clean north vane above the road. The slate lists spare panes in the watchkeeper’s kit in Bellhollow.", seconds: 2100 },
    gather: { regionId: "village_bellhollow", title: "Collect the watchkeeper's spare fireglass", description: "The watchkeeper's kit holds panes wrapped in rags. Find one without a hairline crack and wrap it for the climb back.", label: "Pack a clean pane of fireglass", memory: "", seconds: 600 },
    trial: { regionId: "ridge_beacon", title: "Relight the ridge beacon", description: "Fit a clean pane and choose a vane before drawing an ember into the wick. The watchkeeper tells you to take your hand away if the lamp keeps drawing power after the first flash.", label: "Relight it with the north vane open", memory: "The beam touched the cart road for a breath. The pane clouded, and the watchkeeper showed you the Spark scroll in the service box. With more practice and another pane, you can try to hold that light steady.", seconds: 2700 },
    reward: { regionId: "ridge_beacon", title: "Keep the beacon lit past the first flash", description: "From the wall the watchkeeper can see where the beam strikes the cart road. Fit another pane and hold the Spark until he answers with his lantern.", label: "Hold the flame against the wind", memory: "The watchkeeper lifted his lantern from the wall and held it level. The beam stayed on the bend. His Sustained Flame scroll shows how to steady a working without drawing harder.", seconds: 2700 },
  },
  {
    school: "manaControl",
    appointment: {
      hour: 4,
      routine: "At the fourth bell the miller opens the race to grind the waiting sacks.",
      after: "The miller has diverted the race. The apprentice is feeding grain into the hopper and the test channel is dry.",
    },
    site: { id: "old_mill", displayName: "Old Mill", description: "A millwheel stutters against steady water. Downstream, a second channel is almost dry.", parent: "village_bellhollow", x: 668, y: 505 },
    intro: { regionId: "village_bellhollow", title: "Ask why the old mill wheel stutters", description: "The miller's apprentice has started carrying the flour sacks back empty. The wheel jars every few turns and spills grain before it can reach the millstones.", label: "Ask for the mill path", memory: "Take the path from Bellhollow to the old mill and compare the tail channel with the wheel itself." },
    observe: { regionId: "old_mill", title: "Trace both mill channels", description: "From the bank, the apprentice points out the high splash marks on the tailrace stones. Compare the stains and the twisted brace. The marks are visible even when the miller has diverted the water.", label: "Read the splash marks from the bank", memory: "The intake left a level stain. Only the return climbed high enough to twist its brace. A willow wedge from the fallen birch in the Hollow could hold the return gate while the test race is open.", seconds: 2100 },
    gather: { regionId: "amulet_hollow", title: "Shape a willow wedge at the fallen birch", description: "Cut a sound piece from the willow shoots beside the birch. Trim it to fit the old brace.", label: "Cut a wedge for the return gate", memory: "", seconds: 600 },
    trial: { regionId: "old_mill", title: "Set the return channel without stopping the wheel", description: "Fit the wedge and choose a channel to adjust. The millkeeper shows you a current mark beneath the return gate. He warns you to draw back if you still feel the pull when you lift your hand.", label: "Bleed the return into the dry run", memory: "The wheel ran evenly long enough for a scoop of grain. The wedge swelled tight in its seat. The millkeeper showed you the Patient Current scroll. With practice and a fresh wedge, you can measure what comes back while the test race is open.", seconds: 2700 },
    reward: { regionId: "old_mill", title: "Follow a complete circuit through the mill", description: "Refit the brace and take one reading above the wheel and another below it. The apprentice counts the turns so you can compare them before the miller needs the race for grinding.", label: "Measure what the return carries", memory: "The readings matched while the gate held. The millkeeper's second scroll shows how to tell when something else is feeding the return.", seconds: 2700 },
  },
];

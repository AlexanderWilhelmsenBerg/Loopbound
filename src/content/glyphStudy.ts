import type { ActionDef, Condition, ContentPack, Effect } from "../model/content";

const flag = (flag: string, equals = true): Condition => ({ type: "flag", flag, equals });
const local = (flag: string, equals = true): Condition => ({ type: "loopFlag", flag, equals });
const glyphs = (level: number): Condition => ({ type: "aptitudeAtLeast", school: "glyphs", level });
const note = (topicId: string): Condition => ({ type: "journalTopic", topicId });
const hollow = "amulet_hollow";
const village = "village_bellhollow";
export const shrineMastery = glyphs(1);
const shrine = [shrineMastery, flag("magic_glyphs_foundation_known"), flag("school_glyphs_known"), local("sentry_hunt_active", false)];

export const shrineEdgeReady: NonNullable<ActionDef["methods"][number]["requirements"]> = [
  { ...local("glyph_shrine_edge_spent", false), unmetHint: "The working glazed the thin edge. Come back when the stone is whole in a later loop." },
  { ...local("glyph_shrine_chalk_spent", false), unmetHint: "Wash off the old chalk with spring water before tracing a line." },
];

export function installGlyphStudy(pack: ContentPack): void {
  const actions = pack.actions ??= [];
  const events = pack.storyEvents ??= [];
  const topics = pack.journalTopics ??= [];
  const dialogues = pack.dialogues ??= [];
  (pack.flagsDefined ??= []).push("glyph_shrine_release_confirmed");

  const fieldwork = {
    primaryStat: "instruction:fieldwork",
    animationCategory: "study_solo",
    mastery: { taskRepGain: 0, groupRepGain: 0 },
  };

  actions.push({
    id: "act_study_glyph_margin",
    displayName: "Read the shallow cuts near the spring",
    description: "Step back from the bright crack and compare the shallow copies at the bases of the three stones. You can read these by touch even if the working edge has gone glassy.",
    regionId: hollow,
    category: "Study",
    exertion: "Light",
    persistence: ["persistentProgress", "persistentCompletion"],
    repeatable: true,
    visibleIf: shrine,
    persistentWork: {
      key: "work_hollow_glyph_margin",
      goal: 100,
      unitsPerAction: 100,
      completionEffects: [
        { type: "grantJournal", topicId: "poi_hollow_shrine" },
        { type: "grantJournal", topicId: "topic_glyph_margin" },
      ],
    },
    methods: [{ ...fieldwork, discoveredIf: [shrineMastery], id: "m_read_hollow_glyph_margin", label: "Compare the shallow copies", baseTimeCostSec: 2100 }],
  }, {
    id: "act_test_glyph_release",
    displayName: "Follow the warning stroke through the stone",
    description: "The shallow cut points to a second face. Rest your hand below the break and follow the short stroke until the pull lets go. A live trace will glaze the edge.",
    regionId: hollow,
    category: "Study",
    exertion: "Light",
    persistence: ["loopLocalPhysicalOutcome", "persistentCompletion"],
    repeatable: false,
    visibleIf: [...shrine, note("topic_glyph_margin"), flag("glyph_shrine_trace_known"), flag("glyph_shrine_release_confirmed", false)],
    methods: [{
      ...fieldwork, discoveredIf: [shrineMastery], id: "m_test_glyph_release", label: "Find where the short stroke turns the line back", baseTimeCostSec: 2100,
      requirements: shrineEdgeReady,
      grants: [
        { type: "magicInstability", delta: 45 },
        { type: "setLoopFlag", flag: "glyph_shrine_edge_spent", value: true },
        { type: "setFlag", flag: "glyph_shrine_release_confirmed", value: true },
        { type: "aptitudeXp", school: "glyphs", amount: 54, sourceType: "appliedUse" },
      ],
    }],
  }, {
    id: "act_copy_tower_lock",
    displayName: "Copy the glyphs on the tower gate",
    description: "The last cut runs behind the hinge. Copy each line in order and put a nick on the paper by the hinge, so you remember which way the strokes turn.",
    regionId: "wizard_tower_outer",
    category: "Study",
    exertion: "None",
    persistence: ["persistentCompletion"],
    repeatable: false,
    visibleIf: [flag("tower_counterstroke_known", false)],
    methods: [{ ...fieldwork, id: "m_copy_tower_lock", label: "Copy the cuts and mark the hinge", baseTimeCostSec: 720 }],
  });

  const soloGateReading = [
    glyphs(3), flag("magic_glyphs_tier_3_known"), note("topic_tower_lock_copy"), flag("tower_counterstroke_known", false),
  ];
  actions.push({
    id: "act_decipher_tower_lock_alone",
    displayName: "Decipher the tower gate on your own",
    description: "Read the return stroke against the hinge. The recurring cuts fit the grammar you mastered in Schools.",
    regionId: "wizard_tower_outer",
    category: "Study",
    exertion: "None",
    persistence: ["persistentCompletion"],
    repeatable: false,
    visibleIf: soloGateReading,
    methods: [{ ...fieldwork, id: "m_decipher_tower_lock_alone", discoveredIf: [glyphs(3)], label: "Work out the counterstroke", baseTimeCostSec: 1080 }],
  });

  topics.push(
    {
      id: "topic_tower_counterstroke_alone", category: "intel", title: "The counterstroke you read at the hinge",
      entryText: "You recognized two Holds sharing a stem. The short Release stroke sends the pull back toward the hinge. You can open the working in the right order and remember how in later loops.",
    },
    {
      id: "topic_glyph_margin", category: "intel", title: "The shrine's shallow copies",
      entryText: "One cut runs all the way across a break. That's Join, the repair Sema drew. Two shorter strokes share its stem. The pale copy points to the back face of the middle stone. Trace the forward branch first and watch which stroke carries power.",
    },
    {
      id: "topic_glyph_release", category: "intel", title: "Release turns the line",
      entryText: "The short warning stroke turns the pull back along its own cut. Release works from the far side, while Hold closes against the break. The edge went glassy under your hand. On an unmarked stone, try Join, Hold and Release together and watch what remains joined when you let go.",
    },
    {
      id: "topic_tower_lock_copy", category: "intel", title: "The tower gate's copied glyphs",
      entryText: "You copied the bent line and the tiny return stroke at the tower gate. The nick in the paper shows which side faces the hinge. You can redraw the marks from memory.",
    },
    {
      id: "topic_tower_counterstroke", category: "intel", title: "Sema's counterstroke for the gate",
      entryText: "Sema read the shared stem as a sequence. You recognized Release on the far face. Start hinge-first and lift your hand before the line comes back. You can trace the correction again from memory.",
    },
    {
      id: "topic_sema_glyphs_i", category: "people", title: "Sema wants a second example",
      entryText: "Sema won't take one repaired chip as proof that you can read the shrine. Compare the shallow cuts at the bases of the stones and work out what the shorter lines do.",
    },
    {
      id: "topic_sema_glyphs_ii", category: "people", title: "The strokes Sema could not copy",
      entryText: "Sema's paper copy missed the strokes that only show when the line is pulling. You can read how those strokes change a working. A copy taken from another site might give the two of you something new to compare.",
    },
  );

  for (const [actionId, topicId] of [
    ["act_test_glyph_release", "topic_glyph_release"],
    ["act_copy_tower_lock", "topic_tower_lock_copy"],
  ]) {
    events.push({
      id: `evt_${actionId.slice(4)}`,
      trigger: { type: "actionPerformed", actionId },
      effects: [{ type: "grantJournal", topicId }],
    });
  }

  events.push({
    id: "evt_decipher_tower_lock_alone",
    trigger: { type: "actionPerformed", actionId: "act_decipher_tower_lock_alone" },
    conditions: soloGateReading,
    effects: [
      { type: "setFlag", flag: "tower_counterstroke_known", value: true },
      { type: "grantJournal", topicId: "topic_tower_counterstroke_alone" },
    ],
  });

  function talk(
    id: string,
    title: string,
    description: string,
    conditions: Condition[],
    topicId: string,
    lines: [string, string, string],
    seconds: number,
    effects: Effect[] = [],
  ) {
    actions.push({
      id, displayName: title, description, regionId: village, category: "Social", exertion: "None",
      repeatable: false, persistence: ["persistentCompletion"],
      visibleIf: conditions,
      methods: [{ ...fieldwork, id: `m_${id.slice(4)}`, label: title, baseTimeCostSec: seconds }],
    });
    const dialogueId = `dlg_${id.slice(4)}`;
    dialogues.push({
      id: dialogueId, pausesSim: true,
      lines: lines.map((text, i) => ({ text, speaker: i === 1 ? "player" : "sema" })),
    });
    events.push({
      id: `evt_${id.slice(4)}`,
      trigger: { type: "actionPerformed", actionId: id },
      conditions,
      effects: [...effects, { type: "grantJournal", topicId }, { type: "showDialogue", dialogueId }],
    });
  }

  talk("act_ask_sema_about_first_working", "Tell Sema the repair mark held",
    "Sema is testing his pen on the back of a spoiled copy. Tell him what happened when you joined a chip of slate.",
    [glyphs(1), { type: "aptitudeBelow", school: "glyphs", level: 2 }, note("topic_glyph_first_repair")],
    "topic_sema_glyphs_i", [
      "Mind the good paper. Give me the rough sheet if you need to show me something. What did you try?",
      "The chip stayed joined after I took my hand away. Can you help me read the other cuts?",
      "I've had a wet seam look whole till it dried. I'm not taking your word for it. Take a look at the little copies near the ground. Come back when you can tell me why they differ.",
    ], 300);

  talk("act_show_sema_shrine_words", "Show Sema how the shrine's words work",
    "Set out Join, Hold and Release on three scraps of paper. Show how the marks fit when the stone closes over the light.",
    [glyphs(2), flag("magic_glyphs_tier_2_known"), note("topic_glyph_release")],
    "topic_sema_glyphs_ii", [
      "Put the longer one here where I can see it. That short cut's upside down.",
      "That's how it lies on the far face. Look where the line comes back. If you turn the scrap, Release runs into the cut for Hold.",
      "My copy ends at the lip. I spent a winter trying to make that line join. Let me see where your hand was when it came back.",
    ], 420);

  talk("act_decipher_tower_lock_with_sema", "Decipher the tower gate with Sema",
    "Redraw the gate cuts beside the shrine words. Sema can read the stonecutter’s shorthand. You know which face carries the return when a mark is live.",
    [glyphs(2), flag("magic_glyphs_tier_2_known"), note("topic_glyph_release"), note("topic_tower_lock_copy"), flag("tower_counterstroke_known", false)],
    "topic_tower_counterstroke", [
      "Two Holds share a stem. In a stonecutter's hand that means they answer one after the other. The last cut goes behind the hinge. I can't tell which way it takes the pull.",
      "On the shrine that little turn was Release. The hinge is on this side. What happens if you read from there?",
      "The two Holds come away in order. How did you learn to read a live return like that? Here. Start hinge-first, then take your hand clear before the line comes back.",
    ], 1080, [{ type: "setFlag", flag: "tower_counterstroke_known", value: true }]);

  for (const trigger of ["stateRestored", "loopStart"] as const) {
    events.push({
      id: `evt_keep_known_tower_lock_${trigger}`,
      trigger: { type: trigger }, priority: 85, hideActivity: true,
      conditions: [flag("puzzle_tower_lock_solved"), flag("tower_counterstroke_known", false)],
      effects: [{ type: "setFlag", flag: "tower_counterstroke_known", value: true }],
    });
  }

  events.push({
    id: "evt_reconcile_glyph_fieldwork",
    trigger: { type: "stateRestored" }, repeatable: true, hideActivity: true,
    conditions: [flag("tower_counterstroke_known", false)],
    effects: [{ type: "interruptActiveTask", actionId: "act_crack_tower_gate_lock", logText: "Copy the gate's cuts and take them to Sema before trying the lock." }],
  }, {
    id: "evt_reconcile_shrine_words",
    trigger: { type: "stateRestored" }, repeatable: true, hideActivity: true,
    // The old task could start with only the first trace. A modern task is
    // allowed to resume once its prerequisite has actually been learned.
    conditions: [flag("glyph_shrine_release_confirmed", false)],
    effects: [{ type: "interruptActiveTask", actionId: "act_read_hollow_shrine_glyphs", logText: "You pause at the shallow cuts. Read Release on the far face before joining all three words." }],
  });
}

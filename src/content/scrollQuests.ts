import type { ActionDef, ActionMethod, Condition, ContentPack, Effect } from "../model/content";
import { mapKnowledgeFlag } from "../engine/LoopManager";
import { scrollQuestFirstHalf } from "./scrollQuestFirstHalf";
import { scrollQuestSecondHalf } from "./scrollQuestSecondHalf";
import type { QuestBeat, ScrollQuestSpec } from "./scrollQuestTypes";

export const scrollQuests = [...scrollQuestFirstHalf, ...scrollQuestSecondHalf];

const flag = (name: string, equals = true): Condition => ({ type: "flag", flag: name, equals });
const local = (name: string, equals = true): Condition => ({ type: "loopFlag", flag: name, equals });
const supplyNames = { life: "Fresh pulse-root", evocation: "Clean fireglass", manaControl: "Willow wedge", magitek: "Relay fitting", transmutation: "Quarry sample", manaFusion: "Matched slips" } as const;
const workingStrain = {
  life: { trial: 36, wrong: 62, reward: 43 },
  evocation: { trial: 44, wrong: 70, reward: 53 },
  manaControl: { trial: 35, wrong: 64, reward: 45 },
  magitek: { trial: 40, wrong: 65, reward: 44 },
  transmutation: { trial: 45, wrong: 0, reward: 58 },
  manaFusion: { trial: 55, wrong: 78, reward: 60 },
};

const fieldwork = {
  life: { closesAt: 3, closes: "The witch covers the pen when the hare tires.", alternative: "Follow the thread that moves with the caster", lesson: "The thread jerked as the witch withdrew her hand, even though the hare held still. On a fresh attempt, follow the pulse at the injured foot." },
  evocation: { closesAt: 3, closes: "Glare off the ridge hides the lamp's reflection.", alternative: "Open the soot-black vane", lesson: "The watchkeeper saw the light wash across the scree instead of the road. The arrow under the lid points toward the clean north vane." },
  manaControl: { closesAt: 4, closes: "The miller diverts the water for the next grinding run.", alternative: "Shut the steady intake", lesson: "Shutting the intake slowed the wheel and the return still splashed the sack. Next time brace the return and bleed it into the empty channel." },
  magitek: { closesAt: 3, closes: "The ferryman puts the bells back into market service.", alternative: "Route the near contact back into the same bell", lesson: "The near contact made the flood hammer lift twice. The far contact takes the return. Bring another fitting and put that return on the separate line." },
  transmutation: { closesAt: 4, closes: "The quarrymen take back the assay slab for the next load.", alternative: "Split along the polished face", lesson: "The polished face pulled away intact, leaving the grain that carried the stamp buried. Bring a fresh flake and cut across the seam to expose its layers." },
  manaFusion: { closesAt: 4.5, closes: "Light reaches the stones and washes out the reflection.", alternative: "Let the flame lead and add the current afterwards", lesson: "The spark burned one slip before a return path touched the other. Set the channel first, then join the spark." },
} as const;

// These are long investigative detours, not failed spell casts. The lead only
// teaches where not to go; there is no shortcut reward or hidden XP.
const falseLeads = {
  life: {
    title: "Follow the hare tracks to the upper pool",
    description: "The prints are fresh, one track drags, and a green strand like the witch’s thread is snagged on a stone. The pool upstream might be where the hare got hurt.",
    lesson: "The drag mark ends in reeds, and the green snag is riverweed. Those prints belong to another hare. Go back to the hut and ask which root moved with the injured foot.",
    minutes: 120,
  },
  evocation: {
    title: "Look for the second lamp on the ridge",
    description: "An old chart marks two lights. A matching lamp might still be standing beyond the saddle.",
    lesson: "The second light on the chart was a reflection, not a second beacon. Watch the flare at the lamp that is still standing; its service arrows tell you which vane to open.",
    minutes: 150,
  },
  manaControl: {
    title: "Walk upstream to the spring gates",
    description: "Something must be feeding the wheel in bursts. Follow the race uphill and check who has been working the intake.",
    lesson: "The spring gates have not moved and the intake stays steady all the way down. Watch the return beside the wheel instead.",
    minutes: 165,
  },
  magitek: {
    title: "Check the ferry bell’s old rope",
    description: "A loose rope could catch the second bell at the wrong moment. Follow it down to the ferry landing and watch a full crossing.",
    lesson: "The rope is slack when the other bell answers. The false call travels through Poll’s relay, not the rope. Watch the relay’s contacts during a ferry call.",
    minutes: 135,
  },
  transmutation: {
    title: "Search the quarry’s spoil bank for a second mark",
    description: "There are hundreds of old flakes in the spoil. A matching impression might show what the damaged marker used to look like.",
    lesson: "Every mark on the spoil bank was made by a loading tool. The maker’s impression is on the cut stone, where the assay bench can show which layer carried it.",
    minutes: 180,
  },
  manaFusion: {
    title: "Reconstruct the order from the copied margins",
    description: "The bandits copied two sets of notes onto one sheet. With enough time, perhaps the overwritten marks can be put back in order.",
    lesson: "Both copies omit the stroke that opens the return path. Look for witness marks at the Charcoal Ring to see where the missing stroke lay.",
    minutes: 165,
  },
} as const;

const edges = (toRegionId: string) => ({
  toRegionId,
  baseTimeCostSec: 900,
  category: "Travel" as const,
  exertion: "Light" as const,
  persistence: ["loopLocalPhysicalOutcome", "persistentMastery"] as const,
});

/** Authoring adapter only. These quests use normal map, action, reset and XP semantics. */
export function installScrollQuests(core: ContentPack, act: ContentPack): void {
  const actions = act.actions ??= [];
  const events = act.storyEvents ??= [];
  const topics = act.journalTopics ??= [];
  const flags = act.flagsDefined ??= [];
  const regions = core.regions ??= [];
  const resources = core.resources ??= [];
  const npcs = act.npcs ??= [];
  if (!npcs.some(npc => npc.id === "witch")) {
    npcs.push({ id: "witch", name: "The witch", role: "minor" });
  }

  // An older build could save in the middle of a working before Maren's
  // referral existed. Preserve its spent supplies and witnessed discoveries.
  const returnToMaren = "You still need the dressing lesson at Maren’s bench before continuing this work.";
  events.push({
    id: "evt_restore_maren_referral", trigger: { type: "stateRestored" }, repeatable: true, hideActivity: true,
    conditions: [flag("trail_dressing_recipe_known", false)],
    effects: [
      ...["act_scroll_life_intro", "act_scroll_life_trial", "act_scroll_life_reward", "act_read_magic_foundation_life", "act_tend_commons_garden",
        "act_read_anchor_bindings", "act_ask_witch_about_strain", "act_witch_basin_lesson"].map(actionId =>
        ({ type: "interruptActiveTask" as const, actionId, logText: returnToMaren })),
      { type: "interruptActiveTask", methodIds: [3, 4, 5].map(tier => `m_learn_life_tier_${tier}`), logText: returnToMaren },
    ],
  });

  // The landing is defined by the Magitek expedition below. Maren's dressing
  // can be put to use there once the player has discovered the path.
  actions.push({
    id: "act_dress_ferryman_knuckles",
    displayName: "Bind the ferryman’s knuckles",
    description: "Flour sacks are stacked on the far bank. The ferryman tests his grip on the oar, then puts it down when his knuckles open. You could give him the dressing from Maren’s bench.",
    regionId: "bell_relay",
    category: "Treat",
    exertion: "None",
    persistence: ["loopLocalPhysicalOutcome", "persistentCompletion", "persistentProgress"],
    repeatable: false,
    visibleIf: [flag("trail_dressing_recipe_known")],
    methods: [{
      id: "m_dress_ferryman_knuckles",
      label: "Wrap his hand with a fresh dressing",
      primaryStat: "instruction:fieldwork",
      animationCategory: "gather",
      baseTimeCostSec: 300,
      committed: true,
      mastery: { taskRepGain: 0, groupRepGain: 0 },
      costs: [{ resourceId: "trail_dressing", amount: 1 }],
      skillRelationship: {
        skillId: "alchemy",
        performance: "none",
        practice: { quality: 0.75, challengeProfileId: "adaptive_self_practice" },
      },
      grants: [{ type: "resource", resourceId: "food_ration", amount: 1 }],
    }],
  });
  events.push({
    id: "evt_dress_ferryman_knuckles",
    trigger: { type: "actionPerformed", actionId: "act_dress_ferryman_knuckles" },
    effects: [
      { type: "grantJournal", topicId: "topic_ferryman_dressing" },
      { type: "log", text: "The wrap holds around the oar. The ferryman brings the flour sacks across and hoists the first one onto the landing himself. He gives you bread from his lunch." },
    ],
  });

  for (const { school, site, prerequisites, referral = [], intro, observe, gather, trial, reward } of scrollQuests) {
    const prefix = `scroll_${school}`;
    const met = `${prefix}_lead`;
    const observed = `${prefix}_observed`;
    const tried = `${prefix}_tried`;
    const closed = `${prefix}_closed_this_loop`;
    const failed = `${prefix}_wrong_this_loop`;
    const window = fieldwork[school];
    const cutoffSec = window.closesAt * 3600;
    const cutoffHour = String(Math.floor(cutoffSec / 3600)).padStart(2, "0");
    const cutoffMinute = String(Math.floor((cutoffSec % 3600) / 60)).padStart(2, "0");
    const workingWindow = `Finish before Day 1 · ${cutoffHour}:${cutoffMinute}.`;
    const supply = `${prefix}_supply`;
    const fractureAction = "act_scroll_transmutation_inspect_fracture";
    const fractureChecked = "scroll_transmutation_fracture_checked_this_loop";
    resources.push({ id: supply, displayName: supplyNames[school], icon: "◇", startAmount: 0, showFromStart: false });
    const foundation = `magic_${school}_foundation_known`;
    const tierOne = `school_${school}_known`;
    const tierTwo = `magic_${school}_tier_2_known`;
    flags.push(met, observed, tried, foundation, tierOne, tierTwo);

    if (site) {
      const parent = regions.find(region => region.id === site.parent);
      if (!parent) throw new Error(`Scroll quest ${school} has unknown parent ${site.parent}`);
      const toSite = edges(site.id);
      const fromSite = edges(site.parent);
      parent.travelEdges.push({ ...toSite, persistence: [...toSite.persistence] });
      regions.push({
        id: site.id,
        displayName: site.displayName,
        description: site.description,
        mapPosition: { x: site.x, y: site.y },
        unlockCondition: [flag(met)],
        unlockHint: intro.memory,
        travelEdges: [{ ...fromSite, persistence: [...fromSite.persistence] }],
        generatorsAvailable: [],
      });
      flags.push(mapKnowledgeFlag(site.id));
    }

    events.push({
      id: `evt_${prefix}_working_window_closed`,
      trigger: { type: "inLoopBoundary", sec: cutoffSec },
      conditions: [flag(tierTwo, false)],
      displayName: window.closes,
      hideActivity: true,
      effects: [
        { type: "setLoopFlag", flag: closed, value: true },
        { type: "interruptActiveTask", actionId: `act_${prefix}_trial`, logText: window.closes },
        { type: "interruptActiveTask", actionId: `act_${prefix}_reward`, logText: window.closes },
        ...(school === "transmutation" ? [{ type: "interruptActiveTask" as const, actionId: fractureAction, logText: window.closes }] : []),
      ],
      priority: 70,
    });
    const failureTopic = `topic_${prefix}_wrong_approach`;
    topics.push({ id: failureTopic, category: "intel", title: `What went wrong: ${trial.title}`, entryText: window.lesson });
    events.push({
      id: `evt_${prefix}_wrong_approach`,
      trigger: { type: "actionPerformed", actionId: school === "transmutation" ? fractureAction : `act_${prefix}_trial` },
      conditions: [local(failed)],
      effects: [{ type: "grantJournal", topicId: failureTopic }, { type: "log", text: window.lesson }],
      repeatable: true,
      priority: 40,
    });

    const detour = falseLeads[school];
    const detourId = `act_${prefix}_false_lead`;
    const ruledOut = `${prefix}_false_lead_ruled_out`;
    const detourTopic = `topic_${prefix}_false_lead`;
    flags.push(ruledOut);
    topics.push({ id: detourTopic, title: `Ruled out: ${detour.title}`, category: "intel", entryText: detour.lesson });
    const rememberDetour: Effect[] = [
      { type: "setFlag", flag: ruledOut, value: true },
      { type: "grantJournal", topicId: detourTopic },
      { type: "log", text: detour.lesson },
    ];
    actions.push({
      id: detourId,
      displayName: detour.title,
      description: detour.description,
      regionId: observe.regionId,
      category: "Search",
      exertion: "Light",
      persistence: ["persistentProgress", "persistentCompletion"],
      repeatable: true,
      visibleIf: [flag(met), flag(observed, false), flag(ruledOut, false)],
      persistentWork: { key: `work_${prefix}_false_lead`, goal: 100, unitsPerAction: 100, completionEffects: rememberDetour },
      methods: [{
        id: `m_${prefix}_false_lead`,
        label: detour.title,
        primaryStat: "instruction:fieldwork",
        animationCategory: "explore",
        baseTimeCostSec: detour.minutes * 60,
        mastery: { taskRepGain: 0, groupRepGain: 0 },
      }],
    });
    const make = (
      kind: "intro" | "observe" | "gather" | "trial" | "reward",
      beat: QuestBeat,
      category: ActionDef["category"],
      visibleIf: Condition[],
      requirements: Condition[],
      lockedHint: string,
      grants: NonNullable<ActionMethod["grants"]>,
      learned: boolean,
      usesSupply = false,
    ) => {
      const id = `act_${prefix}_${kind}`;
      const atCamp: Condition[] = beat.regionId === "bandit_camp" ? [local("camp_infiltrated")] : [];
      const gathering = kind === "gather";
      const observing = kind === "observe";
      const working = kind === "trial" || kind === "reward";
      const strain = working ? [{ type: "magicInstability" as const, delta: workingStrain[school][kind] }] : [];
      actions.push({
        id,
        displayName: beat.title,
        description: kind === "trial" || kind === "reward" ? `${beat.description} ${workingWindow}` : beat.description,
        regionId: beat.regionId,
        category,
        exertion: category === "Gather" || category === "Explore" ? "Light" : "None",
        persistence: observing ? ["persistentProgress", "persistentCompletion"] :
          learned ? ["persistentCompletion"] : ["loopLocalPhysicalOutcome"],
        repeatable: gathering || observing || kind === "trial",
        visibleIf: [...visibleIf, ...atCamp],
        ...(observing ? {
          persistentWork: {
            key: `work_${prefix}_observe`, goal: 100, unitsPerAction: 100,
            completionEffects: [{ type: "setFlag" as const, flag: observed, value: true }],
          },
        } : {}),
        methods: [{
          id: `m_${prefix}_${kind}`,
          label: beat.label,
          baseTimeCostSec: beat.seconds ?? 900,
          primaryStat: "instruction:fieldwork",
          animationCategory: category === "Study" ? "study_solo" : "explore",
          mastery: { taskRepGain: 0, groupRepGain: 0 },
          ...(requirements.length ? { requirements, lockedHint } : {}),
          grants: [...strain, ...grants],
          ...(usesSupply ? { costs: [{ resourceId: supply, amount: 1 }] } : {}),
        }, ...(kind === "trial" && school !== "transmutation" ? [{
          id: `m_${prefix}_try_alternative`,
          label: window.alternative,
          baseTimeCostSec: beat.seconds ?? 900,
          primaryStat: "instruction:fieldwork",
          animationCategory: "study_solo",
          mastery: { taskRepGain: 0, groupRepGain: 0 },
          requirements,
          lockedHint,
          costs: [{ resourceId: supply, amount: 1 }],
          grants: [
            { type: "magicInstability" as const, delta: workingStrain[school].wrong },
            { type: "setLoopFlag" as const, flag: failed, value: true },
          ],
        }] : [])],
      });
      if (!beat.memory) return;
      const topicId = `topic_${prefix}_${kind}`;
      topics.push({
        id: topicId,
        category: "intel",
        title: beat.title,
        entryText: kind === "observe" ? `${beat.memory} ${window.closes} ${workingWindow}` : beat.memory,
      });
      const effects: Effect[] = [{ type: "grantJournal", topicId }];
      if (school === "life" && (kind === "observe" || kind === "reward")) {
        const dialogueId = `dlg_${prefix}_${kind}`;
        const dialogues = act.dialogues ??= [];
        dialogues.push({
          id: dialogueId, pausesSim: true,
          lines: [{ speaker: "witch", text: kind === "observe"
            ? "The root by its foot bent on the hare’s breath. The other turned whenever I moved. You can see it breathe from here, if you keep still."
            : "There. The thread goes slack and the pulse stays with the hare. If you ever find a binding around a person, follow it back to their pulse before you touch it." }],
        });
        effects.push({ type: "showDialogue", dialogueId });
      }
      const finished = kind === "trial" ? [flag(tried)] : observing ? [flag(observed)] : undefined;
      events.push({ id: `evt_${prefix}_${kind}`, trigger: { type: "actionPerformed", actionId: id }, conditions: finished, effects, priority: 50 });
    };

    make("intro", intro, "Social", [flag("wore_amulet_once"), ...referral, flag(tierTwo, false), flag(met, false)], prerequisites ?? [],
      "the earlier practical schools and a source lead",
      [{ type: "setFlag", flag: met, value: true }, ...(site ? [{ type: "setFlag" as const, flag: mapKnowledgeFlag(site.id), value: true }] : [])], true);
    make("observe", observe, "Explore", [flag(met), flag(observed, false)], [], "", [], true);
    const hasSupply: Condition = { type: "resourceAtLeast", resourceId: supply, amount: 1 };
    const supplyGrants: NonNullable<ActionMethod["grants"]> = [{ type: "resource", resourceId: supply, amount: 1 }];
    if (school === "transmutation") supplyGrants.push({ type: "setLoopFlag", flag: fractureChecked, value: false });
    make("gather", gather, "Gather", [flag(observed), flag(tierTwo, false)], [], "", supplyGrants, false);
    if (school === "transmutation") {
      const wrongCut = "scroll_transmutation_wrong_cut_remembered";
      const fractureTopic = "topic_scroll_transmutation_fracture";
      flags.push(wrongCut);
      topics.push({
        id: fractureTopic,
        category: "intel",
        title: "Read the fracture edge",
        entryText: "The pale vein runs through the stamp all the way to its backing. Inspect a cross-cut on each new sample; it tells you which grain to preserve.",
      });
      const requirements: Condition[] = [
        local(closed, false), hasSupply,
      ];
      actions.push({
        id: fractureAction,
        displayName: "Cut and inspect the fresh quarry sample",
        description: `Use the assay slab to expose the grain under the face. Check where the pale vein meets the back of the sample. ${workingWindow}`,
        regionId: trial.regionId,
        category: "Craft",
        exertion: "Light",
        persistence: ["loopLocalPhysicalOutcome", "persistentCompletion"],
        repeatable: true,
        visibleIf: [flag(observed), flag(tierTwo, false), local(fractureChecked, false)],
        methods: [
          {
            id: "m_scroll_transmutation_cut_across",
            label: "Cut across the pale seam and check the fracture",
            primaryStat: "instruction:fieldwork",
            animationCategory: "explore",
            baseTimeCostSec: 900,
            mastery: { taskRepGain: 0, groupRepGain: 0 },
            requirements,
            lockedHint: `a fresh quarry sample and a free assay slab. ${workingWindow}`,
            grants: [{ type: "setLoopFlag", flag: fractureChecked, value: true }],
          },
          {
            id: "m_scroll_transmutation_cut_face",
            label: window.alternative,
            primaryStat: "instruction:fieldwork",
            animationCategory: "explore",
            baseTimeCostSec: 900,
            mastery: { taskRepGain: 0, groupRepGain: 0 },
            requirements: [...requirements, flag(wrongCut, false)],
            lockedHint: "a fresh quarry sample and an untried cut",
            costs: [{ resourceId: supply, amount: 1 }],
            grants: [
              { type: "setFlag", flag: wrongCut, value: true },
              { type: "setLoopFlag", flag: failed, value: true },
            ],
          },
        ],
      });
      events.push({
        id: "evt_scroll_transmutation_fracture",
        trigger: { type: "actionPerformed", actionId: fractureAction },
        conditions: [local(fractureChecked)],
        effects: [{ type: "grantJournal", topicId: fractureTopic }],
      });
      for (const kind of ["trial", "reward"]) {
        events.push({
          id: `evt_scroll_transmutation_spend_fracture_${kind}`,
          trigger: { type: "actionStarted", actionId: `act_${prefix}_${kind}` },
          hideActivity: true,
          repeatable: true,
          effects: [{ type: "setLoopFlag", flag: fractureChecked, value: false }],
        });
      }
    }

    const fractureRequirement = school === "transmutation" ? [local(fractureChecked)] : [];
    const sampleHint = school === "transmutation" ? "a fresh sample with its fracture inspected" :
      school === "life" ? "Maren’s trail-dressing lesson and a fresh pulse-root" : "fresh materials";
    const clearedAttempt: NonNullable<ActionMethod["grants"]> = [{ type: "setLoopFlag", flag: failed, value: false }];
    if (school === "transmutation") clearedAttempt.push({ type: "setLoopFlag", flag: fractureChecked, value: false });
    make("trial", trial, "Study", [flag(observed), flag(tried, false)],
      [local(closed, false), ...referral, ...fractureRequirement],
      `${sampleHint}. ${workingWindow}`,
      [{ type: "setFlag", flag: tried, value: true }, { type: "setFlag", flag: foundation, value: true }, { type: "setFlag", flag: tierOne, value: true },
        ...clearedAttempt,
        ...(school === "transmutation" ? [{ type: "aptitudeXp" as const, school, sourceType: "appliedUse" as const, amount: 28 }] : [])], true, true);
    make("reward", reward, "Study", [flag(tried), flag(tierTwo, false)],
      [local(closed, false), ...referral, ...fractureRequirement, { type: "aptitudeAtLeast", school, level: 1 }],
      `practical tier I and ${sampleHint}. ${workingWindow}`,
      [{ type: "setFlag", flag: tierTwo, value: true }, ...clearedAttempt,
        ...(school === "transmutation" ? [{ type: "aptitudeXp" as const, school, sourceType: "appliedUse" as const, amount: 55 }] : [])], true, true);
  }
}

import type { ActionDef, ActionMethod, Condition, ContentPack, Effect } from "../model/content";
import { mapKnowledgeFlag } from "../engine/LoopManager";
import { scrollQuestFirstHalf } from "./scrollQuestFirstHalf";
import { scrollQuestSecondHalf } from "./scrollQuestSecondHalf";
import type { QuestBeat, ScrollQuestSpec } from "./scrollQuestTypes";

export const scrollQuests = [...scrollQuestFirstHalf, ...scrollQuestSecondHalf];

const flag = (name: string, equals = true): Condition => ({ type: "flag", flag: name, equals });
const local = (name: string, equals = true): Condition => ({ type: "loopFlag", flag: name, equals });
const supplyNames = { life: "Fresh pulse-root", evocation: "Clean fireglass", manaControl: "Willow wedge", magitek: "Relay fitting", transmutation: "Quarry sample", manaFusion: "Matched slips" } as const;

const fieldwork = {
  life: { closesAt: 3, closes: "The hare tires after the third bell.", alternative: "Follow the thread that moves with the caster", lesson: "A thread following the witch's hand is her own current. It tells you nothing about the hare; on a fresh attempt, follow the injured foot instead." },
  evocation: { closesAt: 3, closes: "After the third bell the ridge glare hides the reflection.", alternative: "Open the soot-black vane", lesson: "The dark vane collects soot because it faces the wrong way. Next time open the clean north vane, as the service arrows show." },
  manaControl: { closesAt: 4, closes: "At the fourth bell the miller diverts the race.", alternative: "Shut the steady intake", lesson: "Diverting the intake only slows the wheel. The return still surges. Brace the return and bleed its surplus into the empty channel next loop." },
  magitek: { closesAt: 3, closes: "The relay is in market service after the third bell.", alternative: "Route the near contact back into the same bell", lesson: "The near contact rang the wrong bell twice. The far contact is the actual return. Bring another fitting and put that return on the separate line." },
  transmutation: { closesAt: 4, closes: "The quarry's assay slab is needed for work after the fourth bell.", alternative: "Split along the polished face", lesson: "The polished face pulled away intact, but it hid the grain that carried the stamp. The flake is spent. Next loop bring a fresh sample and cut across the seam to see its layers." },
  manaFusion: { closesAt: 4.5, closes: "The clearing loses its steady shade halfway past the fourth bell.", alternative: "Let the flame lead and add the current afterwards", lesson: "The spark spent itself before the return was open. On another loop establish a return path first and only then join the second working." },
} as const;

// These are long investigative detours, not failed spell casts. The lead only
// teaches where not to go; there is no shortcut reward or hidden XP.
const falseLeads = {
  life: {
    title: "Follow the hare tracks to the upper pool",
    description: "The prints are fresh, one track drags, and a green strand like the witch’s thread is snagged on a stone. The pool upstream might be where the hare got hurt.",
    lesson: "The drag mark ends in reeds, and the green snag is riverweed. Those prints belong to another hare. Next loop, stay at the hut and watch which thread moves with the injured foot.",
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
    lesson: "Both copies omit the stroke that opens the return path. No amount of rereading can restore it. Watch the live seal at the Charcoal Ring instead.",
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

  for (const { school, site, prerequisites, intro, observe, gather, trial, reward } of scrollQuests) {
    const prefix = `scroll_${school}`;
    const met = `${prefix}_lead`;
    const observed = `${prefix}_observed`;
    const tried = `${prefix}_tried`;
    const spent = `${prefix}_spent_this_loop`;
    const closed = `${prefix}_closed_this_loop`;
    const failed = `${prefix}_wrong_this_loop`;
    const window = fieldwork[school];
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
      id: `evt_${prefix}_window_closed`,
      trigger: { type: "inLoopBoundary", sec: window.closesAt * 3600 },
      conditions: [flag(observed), flag(tierTwo, false), local(spent, false)],
      displayName: window.closes,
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
      priority: 40,
    });

    const detour = falseLeads[school];
    // Catching the contradiction takes most of the walk, not merely starting it.
    const contradictionSec = detour.minutes * 60 * 0.6;
    const detourId = `act_${prefix}_false_lead`;
    const ruledOut = `${prefix}_false_lead_ruled_out`;
    const detourActive = `${prefix}_false_lead_active`;
    const foundContradiction = `${prefix}_false_lead_contradiction`;
    const checkpoint = `${prefix}_false_lead_checkpoint`;
    const detourTopic = `topic_${prefix}_false_lead`;
    flags.push(ruledOut);
    topics.push({ id: detourTopic, title: `Ruled out: ${detour.title}`, category: "intel", entryText: detour.lesson });
    const rememberDetour: Effect[] = [
      { type: "setFlag", flag: ruledOut, value: true },
      { type: "setLoopFlag", flag: spent, value: true },
      { type: "setLoopFlag", flag: detourActive, value: false },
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
      persistence: ["persistentCompletion"],
      repeatable: false,
      visibleIf: [flag(met), flag(observed, false), flag(ruledOut, false), local(spent, false)],
      methods: [{
        id: `m_${prefix}_false_lead`,
        label: detour.title,
        primaryStat: "instruction:fieldwork",
        animationCategory: "explore",
        baseTimeCostSec: detour.minutes * 60,
        mastery: { taskRepGain: 0, groupRepGain: 0 },
      }],
    });
    events.push(
      {
        id: `evt_${prefix}_false_lead_started`,
        displayName: detour.title,
        trigger: { type: "actionStarted", actionId: detourId },
        repeatable: true,
        effects: [
          { type: "setLoopFlag", flag: detourActive, value: true },
          { type: "setLoopFlag", flag: foundContradiction, value: false },
          { type: "scheduleBoundary", boundaryId: checkpoint, delaySec: contradictionSec },
        ],
      },
      {
        id: `evt_${prefix}_false_lead_cancelled`,
        displayName: "Left the search unfinished",
        trigger: { type: "actionCancelled", actionId: detourId },
        repeatable: true,
        effects: [{ type: "setLoopFlag", flag: detourActive, value: false }],
      },
      {
        id: `evt_${prefix}_false_lead_contradiction`,
        displayName: "A detail does not fit",
        trigger: { type: "scheduledBoundary", boundaryId: checkpoint },
        conditions: [local(detourActive)],
        repeatable: true,
        effects: [{ type: "setLoopFlag", flag: foundContradiction, value: true }],
      },
      {
        id: `evt_${prefix}_false_lead_completed`,
        displayName: "The trail went nowhere",
        trigger: { type: "actionPerformed", actionId: detourId },
        effects: rememberDetour,
      },
      ...(act.catastropheProfiles ?? []).map(profile => ({
        id: `evt_${prefix}_false_lead_expired_${profile.id}`,
        displayName: "The trail went nowhere before the end",
        trigger: { type: "catastropheDeadlineReached" as const, profileId: profile.id },
        conditions: [local(detourActive), local(foundContradiction), flag(ruledOut, false)],
        effects: rememberDetour,
      })),
    );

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
      actions.push({
        id,
        displayName: beat.title,
        description: kind === "trial" || kind === "reward" ? `${beat.description} ${window.closes}` : beat.description,
        regionId: beat.regionId,
        category,
        exertion: category === "Gather" || category === "Explore" ? "Light" : "None",
        persistence: learned ? ["persistentCompletion"] : ["loopLocalPhysicalOutcome"],
        repeatable: false,
        visibleIf: [...visibleIf, ...atCamp],
        methods: [{
          id: `m_${prefix}_${kind}`,
          label: beat.label,
          baseTimeCostSec: beat.seconds ?? 900,
          primaryStat: "instruction:fieldwork",
          animationCategory: category === "Study" ? "study_solo" : "explore",
          mastery: { taskRepGain: 0, groupRepGain: 0 },
          ...(requirements.length ? { requirements, lockedHint } : {}),
          grants,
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
            { type: "setLoopFlag" as const, flag: spent, value: true },
            { type: "setLoopFlag" as const, flag: failed, value: true },
          ],
        }] : [])],
      });
      if (!beat.memory) return;
      const topicId = `topic_${prefix}_${kind}`;
      topics.push({ id: topicId, category: "intel", title: beat.title, entryText: beat.memory });
      const effects: Effect[] = [{ type: "grantJournal", topicId }];
      if (school === "life" && (kind === "observe" || kind === "reward")) {
        const dialogueId = `dlg_${prefix}_${kind}`;
        const dialogues = act.dialogues ??= [];
        dialogues.push({
          id: dialogueId, pausesSim: true,
          lines: [{ speaker: "witch", text: kind === "observe"
            ? "Watch the hare, not my hand. If the thread moves with me, it tells us nothing about the foot."
            : "There. Slack the thread and the pulse stays with the hare. At the tower, ask which direction the life is flowing." }],
        });
        effects.push({ type: "showDialogue", dialogueId });
      }
      events.push({ id: `evt_${prefix}_${kind}`, trigger: { type: "actionPerformed", actionId: id }, ...(kind === "trial" ? { conditions: [flag(tried)] } : {}), effects, priority: 50 });
    };

    make("intro", intro, "Social", [flag("wore_amulet_once"), flag(tierTwo, false), flag(met, false)], prerequisites ?? [],
      "the earlier practical schools and a source lead",
      [{ type: "setFlag", flag: met, value: true }, ...(site ? [{ type: "setFlag" as const, flag: mapKnowledgeFlag(site.id), value: true }] : [])], true);
    make("observe", observe, "Explore", [flag(met), flag(observed, false)], [local(spent, false)],
      "a fresh loop; there is no time for another search here",
      [{ type: "setFlag", flag: observed, value: true }, { type: "setLoopFlag", flag: spent, value: true }], true);
    make("gather", gather, "Gather", [flag(observed), flag(tierTwo, false)], [local(spent, false)],
      "a fresh loop: the first attempt already disturbed this work",
      [{ type: "resource", resourceId: supply, amount: 1 }], false);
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
        local(spent, false), local(closed, false), { type: "resourceAtLeast", resourceId: supply, amount: 1 },
      ];
      actions.push({
        id: fractureAction,
        displayName: "Cut and inspect the fresh quarry sample",
        description: "Use the assay slab to expose the grain under the face. A pretty surface cannot tell you whether the vein will carry the mark.",
        regionId: trial.regionId,
        category: "Craft",
        exertion: "Light",
        persistence: ["loopLocalPhysicalOutcome", "persistentCompletion"],
        repeatable: false,
        visibleIf: [flag(observed), flag(tierTwo, false)],
        methods: [
          {
            id: "m_scroll_transmutation_cut_across",
            label: "Cut across the pale seam and check the fracture",
            primaryStat: "instruction:fieldwork",
            animationCategory: "explore",
            baseTimeCostSec: 900,
            mastery: { taskRepGain: 0, groupRepGain: 0 },
            requirements,
            lockedHint: `a fresh quarry sample and a free assay slab. ${window.closes}`,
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
              { type: "setLoopFlag", flag: spent, value: true },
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
    }

    const fractureRequirement = school === "transmutation" ? [local(fractureChecked)] : [];
    const sampleHint = school === "transmutation" ? "a cross-cut inspected this loop" : "the remembered material";
    make("trial", trial, "Study", [flag(observed), flag(tried, false)],
      [local(spent, false), local(closed, false), ...fractureRequirement],
      `${sampleHint}, a fresh loop, and the working window. ${window.closes}`,
      [{ type: "setFlag", flag: tried, value: true }, { type: "setFlag", flag: foundation, value: true }, { type: "setFlag", flag: tierOne, value: true },
        { type: "setLoopFlag", flag: spent, value: true },
        ...(school === "transmutation" ? [{ type: "aptitudeXp" as const, school, sourceType: "appliedUse" as const, amount: 28 }] : [])], true, true);
    make("reward", reward, "Study", [flag(tried), flag(tierTwo, false)],
      [local(spent, false), local(closed, false), ...fractureRequirement, { type: "aptitudeAtLeast", school, level: 1 }],
      `practical tier I, ${sampleHint}, and the working window. ${window.closes}`,
      [{ type: "setFlag", flag: tierTwo, value: true }, { type: "setLoopFlag", flag: spent, value: true },
        ...(school === "transmutation" ? [{ type: "aptitudeXp" as const, school, sourceType: "appliedUse" as const, amount: 55 }] : [])], true, true);
  }
}

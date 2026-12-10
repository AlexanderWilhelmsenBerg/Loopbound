import { PRACTICED_MAGIC_SENSE } from "../engine/magicInstability";
import type { ActionDef, Condition, ContentPack } from "../model/content";

const flag = (id: string, equals = true): Condition => ({ type: "flag", flag: id, equals });

/** The first applied slice: dangerous amulet work, a reluctant teacher and
 * optional field applications. Reading scrolls and the main rescue do not
 * require an instability grind. */
export function installMagicFieldwork(act: ContentPack): void {
  const actions = act.actions ??= [];
  const events = act.storyEvents ??= [];
  const topics = act.journalTopics ??= [];
  const dialogues = act.dialogues ??= [];
  (act.flagsDefined ??= []).push("magic_sense_teacher_terms", "magic_sense_witch_taught", "magic_sense_tower_drain_known");
  const topicsById = [
    { id: "knowledge_magic_recoil", title: "The working that didn't stop", entryText: "The pull tightened behind your teeth after you let go. Then everything went white, and you were back at the Hollow." },
    { id: "knowledge_magic_sense", title: "Magic Sense", entryText: "You can feel the difference between a working that has stopped and a pull that stays in your body after you let go." },
    { id: "topic_magic_teacher_terms", title: "The witch's terms", entryText: "The witch wants you to show that you can follow a living thread without disturbing its subject. Once you can read her second Life scroll in practice, bring two portions of water from the Cold Spring to ground her basin demonstration." },
    { id: "topic_magic_tower_spill", title: "The tower's second stain", entryText: "The soot around the threshold is old smoke. The ache behind your teeth comes from a thinner return mark below it. The stone culvert carries loose strain out into wet ground; it can ground a charge without touching the gate." },
  ];
  topics.push(...topicsById.map(topic => ({ ...topic, category: "intel" as const })));

  actions.push({
    id: "act_ask_witch_about_strain",
    displayName: "Ask the witch about a working that won't let go",
    description: "She puts both hands flat on the table before she'll even hear the question.",
    regionId: "witch_clearing",
    category: "Social",
    exertion: "None",
    persistence: ["persistentCompletion"],
    repeatable: false,
    visibleIf: [flag("trail_dressing_recipe_known"), flag("magic_life_foundation_known"), flag("magic_sense_teacher_terms", false)],
    methods: [{ id: "m_ask_witch_about_strain", label: "Ask how she knows when to stop", primaryStat: "instruction:fieldwork", animationCategory: "study_solo", baseTimeCostSec: 900, mastery: { taskRepGain: 0, groupRepGain: 0 } }],
  });
  dialogues.push({
    id: "dlg_magic_teacher_terms",
    pausesSim: true,
    lines: [
      { speaker: "witch", text: "I used to keep the working going until I was sure it would hold. Then one went on after I took my hands away. It burned down my kitchen." },
      { speaker: "witch", text: "Bring enough spring water to fill the basin. When you can follow the thread all the way back, show me you can read a pulse without touching the hare." },
    ],
  });
  events.push({
    id: "evt_magic_teacher_terms", trigger: { type: "actionPerformed", actionId: "act_ask_witch_about_strain" },
    effects: [
      { type: "setFlag", flag: "magic_sense_teacher_terms", value: true },
      { type: "grantJournal", topicId: "topic_magic_teacher_terms" },
      { type: "showDialogue", dialogueId: "dlg_magic_teacher_terms" },
    ],
  });

  actions.push({
    id: "act_witch_basin_lesson",
    displayName: "Set the witch's basin with water from the spring",
    description: "Fill the basin while she watches. From outside the pen, explain how you can distinguish the hare's own pulse from a thread drawn around it. She uses the water to ground a small working along the rim.",
    regionId: "witch_clearing",
    category: "Study",
    exertion: "None",
    persistence: ["loopLocalPhysicalOutcome", "persistentCompletion"],
    repeatable: false,
    visibleIf: [flag("magic_sense_teacher_terms"), flag("magic_sense_witch_taught", false)],
    methods: [{
      id: "m_witch_basin_lesson", label: "Fill the basin and explain the hare’s pulse", primaryStat: "instruction:fieldwork",
      animationCategory: "study_solo", baseTimeCostSec: 1800, mastery: { taskRepGain: 0, groupRepGain: 0 },
      costs: [{ resourceId: "water_portion", amount: 2 }],
      requirements: [flag("trail_dressing_recipe_known"), flag("magic_life_tier_2_known"), { type: "aptitudeAtLeast", school: "life", level: 1 }],
      lockedHint: "the second Life scroll, practical Life I, and two portions of spring water",
    }],
  });
  dialogues.push({
    id: "dlg_magic_basin_lesson",
    pausesSim: true,
    lines: [
      { speaker: "witch", text: "Good. You left the hare alone. Now feel the thin line at the rim. My hand is off the basin, but the current is still pulling." },
      { speaker: "witch", text: "The wet rim gives the pull somewhere to go. If your own working keeps pulling, find running water over stone and let the strain run with it." },
    ],
  });
  events.push({
    id: "evt_magic_basin_lesson", trigger: { type: "actionPerformed", actionId: "act_witch_basin_lesson" },
    effects: [
      { type: "teachMagicSense" },
      { type: "raiseSkillCeilingAtLeast", skillId: "magic_sense", value: 50 },
      { type: "setFlag", flag: "magic_sense_witch_taught", value: true },
      { type: "grantJournal", topicId: "knowledge_magic_sense" },
      { type: "showDialogue", dialogueId: "dlg_magic_basin_lesson" },
    ],
  });

  // The old basin lesson was one-time. Its retained completion is proof of
  // instruction on both a mid-loop import and the first wake after an ended save.
  for (const trigger of ["stateRestored", "loopStart"] as const) {
    events.push({
      id: `evt_remember_basin_instruction_${trigger}`, trigger: { type: trigger }, hideActivity: true,
      conditions: [flag("magic_sense_witch_taught"), { type: "skillCeilingBelow", skillId: "magic_sense", value: 50 }],
      effects: [{ type: "raiseSkillCeilingAtLeast", skillId: "magic_sense", value: 50 }],
    });
  }

  const sense: Condition = { type: "skillKnown", skillId: "magic_sense" };
  function ground(id: string, place: string, description: string, requirements: Condition[], seconds: number, pull: number): ActionDef {
    return {
      id, displayName: "Let the strain run into wet stone", description, regionId: place,
      category: "Utility", exertion: "Light", persistence: ["loopLocalPhysicalOutcome"], repeatable: true,
      visibleIf: [sense, ...requirements],
      methods: [{
        id: `m_${id.slice(4)}`, label: "Let the loose current drain", primaryStat: "instruction:fieldwork",
        animationCategory: "study_solo", baseTimeCostSec: seconds, mastery: { taskRepGain: 0, groupRepGain: 0 },
        grants: [{ type: "magicInstability", delta: -pull }],
      }],
    };
  }
  actions.push(
    ground("act_ground_strain_at_spring", "amulet_hollow", "Where the Cold Spring washes the rock, hold the amulet still until the pull in your hands lets go.",
      [{ type: "journalTopic", topicId: "poi_hollow_spring" }], 2100, 55),
    ground("act_ground_strain_at_tower", "wizard_tower_outer", "Put the loose current to the wet stone lip below the ward. The culvert drains it without moving the gate.",
      [flag("magic_sense_tower_drain_known")], 900, 55),
    {
      id: "act_read_tower_spill", displayName: "Read the second stain below the tower lock",
      description: "The soot and the ache behind your teeth don't begin in the same place. Follow the weaker impression instead of the more visible mark.",
      regionId: "wizard_tower_outer", category: "Explore", exertion: "Light", persistence: ["persistentCompletion"],
      repeatable: false,
      visibleIf: [sense, { type: "journalTopic", topicId: "topic_vane_ward_response" }, flag("magic_sense_tower_drain_known", false)],
      methods: [{ id: "m_read_tower_spill", label: "Trace the strain to its outlet", primaryStat: "instruction:fieldwork",
        animationCategory: "explore", baseTimeCostSec: 1200, mastery: { taskRepGain: 0, groupRepGain: 0 },
        requirements: [{ type: "skillAtLeast", skillId: "magic_sense", competence: PRACTICED_MAGIC_SENSE }],
        lockedHint: "More experience with magical strain or instruction from someone who can distinguish it from the working." }],
    },
  );
  events.push({
    id: "evt_magic_tower_spill", trigger: { type: "actionPerformed", actionId: "act_read_tower_spill" },
    effects: [
      { type: "setFlag", flag: "magic_sense_tower_drain_known", value: true },
      { type: "grantJournal", topicId: "topic_magic_tower_spill" },
    ],
  });
}

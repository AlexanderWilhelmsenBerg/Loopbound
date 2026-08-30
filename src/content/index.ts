import type {
  ActionDef,
  ActionMethod,
  BalanceConfig,
  Condition,
  ContentIndex,
  ContentPack,
} from "../model/content";
import type { SchoolId } from "../model/types";
import { ALL_SCHOOLS } from "../model/types";
import { buildContentIndex } from "../engine/contentLoader";
import { mapKnowledgeFlag } from "../engine/LoopManager";
import balanceJson from "./balance.json";
import manifestJson from "./manifest.json";
import coreJson from "./core.json";
import act1Json from "./act1.json";
import prologueExpansionJson from "./prologue-expansion.json";

function clonePack(json: unknown): ContentPack {
  return JSON.parse(JSON.stringify(json)) as ContentPack;
}

function addRegionReveal(pack: ContentPack, eventId: string, regionId: string): void {
  const event = pack.storyEvents?.find((candidate) => candidate.id === eventId);
  if (!event) return;
  const flag = mapKnowledgeFlag(regionId);
  if (event.effects.some((effect) => effect.type === "setFlag" && effect.flag === flag)) return;
  event.effects.push({ type: "setFlag", flag, value: true });
}

const SCHOOL_DISCOVERY_FLAGS: Record<SchoolId, string> = {
  evocation: "school_evocation_known",
  glyphs: "school_glyphs_known",
  magitek: "school_magitek_known",
  manaControl: "school_manaControl_known",
  life: "school_life_known",
  manaFusion: "school_manaFusion_known",
  transmutation: "school_transmutation_known",
};

const SCHOOL_DISCOVERY_HINTS: Record<SchoolId, string> = {
  evocation: "Find an Evocation tutor or one of the few surviving primers.",
  glyphs: "Old Sema in Bellhollow teaches letters that glow.",
  magitek: "Poll the Tinker can explain why his machines hum like the amulet.",
  manaControl: "Find a channeling tutor or manual. The amulet itself is not a teacher.",
  life: "Maren the Herbalist knows more than gardening.",
  manaFusion: "Find a rare treatise on combining schools after learning two foundations.",
  transmutation: "Find proper transmutation notes in the tower — guessing at matter is a bad hobby.",
};

const TIER_LESSONS: Record<SchoolId, Record<number, string>> = {
  evocation: {
    1: "Ember Primer — the Spark formula",
    2: "Sustained Flame form",
    3: "Torrent pattern",
    4: "Storm lattice",
    5: "Sunspear formula",
  },
  glyphs: {
    1: "Sema's first letters",
    2: "Working Syntax notes",
    3: "Recursive Grammar",
    4: "Conditional Inscriptions",
    5: "Authorship marginalia",
  },
  magitek: {
    1: "Poll's apprentice schematics",
    2: "Detection Instrument plans",
    3: "Precision Analysis designs",
    4: "Self-Tuning Device theory",
    5: "Masterwright schematics",
  },
  manaControl: {
    1: "The Patient Current — a channeler's manual",
    2: "Tracing Currents exercise",
    3: "Reservoir discipline",
    4: "Stillwater practice",
    5: "Sea Channeling",
  },
  life: {
    1: "Maren's lesson on living mana",
    2: "Reading the Pulse",
    3: "Mending form",
    4: "Binding Weave",
    5: "Bloom treatise",
  },
  manaFusion: {
    1: "Concordance of Joined Currents",
    2: "Double Braid exercise",
    3: "Harmonic Fusion",
    4: "Stable Composite theory",
    5: "Unified Weave",
  },
  transmutation: {
    1: "Vane's introductory conversion notes",
    2: "Material Ratios",
    3: "Conservation Proof",
    4: "Living Matter Limits",
    5: "Master Conversion",
  },
};

function tierKnowledgeFlag(school: SchoolId, tier: number): string {
  return tier === 1 ? SCHOOL_DISCOVERY_FLAGS[school] : `magic_${school}_tier_${tier}_known`;
}

function lessonMethod(
  school: SchoolId,
  tier: number,
  baseTimeCostSec: number,
  extraRequirements: Condition[] = []
): ActionMethod {
  const knowledgeFlag = tierKnowledgeFlag(school, tier);
  const requirements: Condition[] = [
    { type: "flag", flag: knowledgeFlag, equals: false },
    ...extraRequirements,
  ];
  if (tier > 1) {
    requirements.push(
      { type: "flag", flag: SCHOOL_DISCOVERY_FLAGS[school], equals: true },
      { type: "aptitudeAtLeast", school, level: tier - 1 }
    );
  }

  return {
    id: `m_learn_${school}_tier_${tier}`,
    label: TIER_LESSONS[school][tier],
    requirements,
    primaryStat: "muscleMemory:study",
    animationCategory: "study_solo",
    baseTimeCostSec,
    grants: [{ type: "setFlag", flag: knowledgeFlag, value: true }],
  };
}

function addKnowledgeAction(pack: ContentPack, action: ActionDef): void {
  pack.actions = pack.actions ?? [];
  if (!pack.actions.some((candidate) => candidate.id === action.id)) pack.actions.push(action);
}

function patchedCorePack(): ContentPack {
  const pack = clonePack(coreJson);
  const bellhollow = pack.regions?.find((region) => region.id === "village_bellhollow");
  if (bellhollow) bellhollow.mapKnownFromStart = true;

  pack.storyEvents = pack.storyEvents ?? [];
  for (const school of pack.schools ?? []) {
    const discoveryFlag = SCHOOL_DISCOVERY_FLAGS[school.id];
    const existingNonDiscovery = (school.unlockCondition ?? []).filter(
      (condition) => !(condition.type === "flag" && String(condition.flag).startsWith("school_")) &&
        !(school.id === "evocation" && condition.type === "flag" && condition.flag === "wore_amulet_once")
    );
    school.unlockCondition = [
      { type: "flag", flag: discoveryFlag, equals: true },
      ...existingNonDiscovery,
    ];
    school.unlockHint = SCHOOL_DISCOVERY_HINTS[school.id];

    for (const tier of school.tiers) {
      tier.knowledgeFlag = tierKnowledgeFlag(school.id, tier.tier);
      tier.knowledgeHint = TIER_LESSONS[school.id][tier.tier];
      pack.storyEvents.push({
        id: `evt_knowledge_gate_${school.id}_${tier.tier}`,
        trigger: { type: "aptitudeAtLeast", school: school.id, level: tier.tier },
        conditions: [{ type: "flag", flag: tier.knowledgeFlag, equals: false }],
        effects: [{ type: "gateAptitudeTier", school: school.id, tier: tier.tier }],
        repeatable: true,
        priority: 10_000,
      });
    }
  }

  return pack;
}

function patchedAct1Pack(): ContentPack {
  const pack = clonePack(act1Json);

  const orchard = pack.regions?.find((region) => region.id === "orchard_row");
  if (orchard) {
    orchard.travelEdges = [{ toRegionId: "orchard_gate", baseTimeCostSec: 300 }];
    orchard.mapKnownFromStart = true;
  }

  for (const action of pack.actions ?? []) {
    if (action.regionId !== "orchard_row" || action.id === "act_follow_bandits") continue;
    action.visibleIf = [
      ...(action.visibleIf ?? []),
      { type: "loopFlag", flag: "raid_happened", equals: false },
    ];
  }
  const shadow = pack.actions?.find((action) => action.id === "act_follow_bandits");
  if (shadow) {
    shadow.displayName = "Shadow the bandits";
    shadow.description = "Torchlight, moving fast toward the treeline. Stay low. Stay quiet. Do not lose them.";
  }

  const orchardStranded = pack.storyEvents?.find((event) => event.id === "evt_orchard_stranded");
  if (orchardStranded) {
    orchardStranded.conditions = [
      ...(orchardStranded.conditions ?? []),
      { type: "loopFlag", flag: "left_orchard", equals: false },
    ];
  }

  pack.storyEvents = pack.storyEvents ?? [];
  pack.dialogues = pack.dialogues ?? [];

  // Wearing the amulet binds the loop, but does not itself kill the player or
  // advance the loop number. Loop 1 continues until the first actual death.
  const bindingEvent = pack.storyEvents.find((event) => event.id === "evt_first_death");
  if (bindingEvent) {
    bindingEvent.effects = bindingEvent.effects.filter(
      (effect) => !(effect.type === "showDialogue" && effect.dialogueId === "dlg_first_death")
    );
    bindingEvent.effects.push({ type: "showDialogue", dialogueId: "dlg_amulet_bound" });
  }
  if (!pack.dialogues.some((dialogue) => dialogue.id === "dlg_amulet_bound")) {
    pack.dialogues.push({
      id: "dlg_amulet_bound",
      pausesSim: true,
      lines: [
        {
          speaker: "narration",
          text: "The clasp clicks shut. The stone goes colder than the night — then still. Nothing rewinds. You are still here.",
        },
        {
          speaker: "narration",
          text: "Boots move somewhere beyond the trees. Whatever the amulet just did, you have not survived long enough to understand it yet.",
        },
      ],
    });
  }

  // Once the amulet is bound, the Hollow gameplay starts immediately even
  // though the counter still says Loop 1.
  for (const id of ["act_hide_in_hollow", "act_scavenge_sword", "act_fight_bandit_sentry"]) {
    const action = pack.actions?.find((candidate) => candidate.id === id);
    if (!action) continue;
    action.visibleIf = [
      ...(action.visibleIf ?? []).filter((condition) => condition.type !== "loopNumberAtLeast"),
      { type: "flag", flag: "wore_amulet_once", equals: true },
    ];
  }

  // The sentry is intentionally enormous on the first attempt: 3h45m of work.
  // The player dies well before completion, but every minute spent fighting is
  // continuous swordplay practice. Diminishing mastery eventually makes the
  // total fight shorter than the time the player can survive it.
  const sentryAction = pack.actions?.find((action) => action.id === "act_fight_bandit_sentry");
  const swordMethod = sentryAction?.methods.find((method) => method.id === "method_sword");
  if (sentryAction && swordMethod) {
    sentryAction.displayName = "Attack the Hollow sentry";
    sentryAction.description =
      "He is much better than you. The fight is measured in hours, but each death leaves the timing in your hands.";
    swordMethod.requirements = (swordMethod.requirements ?? []).filter(
      (condition) => condition.type !== "muscleMemoryUpgrade"
    );
    swordMethod.primaryStat = "combatAptitude:swordplay";
    swordMethod.baseTimeCostSec = 13_500;
    swordMethod.committed = true;
    swordMethod.practice = {
      repId: "rep_swordplay",
      repsPerLoopSec: 1 / 1800,
      failure: {
        baseSurvivalSec: 700,
        masteryExponent: 1.4,
        headline: "The Hollow sentry kills you — but not before teaching you more of the fight.",
      },
    };
    swordMethod.grants = (swordMethod.grants ?? []).filter(
      (grant) =>
        grant.type !== "muscleMemoryReps" &&
        !(grant.type === "setLoopFlag" && grant.flag === "sentry_down")
    );
  }

  // Victory is no longer tied to a fixed attempt number. If the long action
  // actually completes, the old victory events are allowed to fire normally.
  const sentryDown = pack.storyEvents.find((event) => event.id === "evt_sentry_down");
  if (sentryDown) {
    sentryDown.conditions = (sentryDown.conditions ?? []).filter(
      (condition) =>
        !(condition.type === "flag" && condition.flag.startsWith("sentry_attempt_")) &&
        !(condition.type === "loopFlag" && condition.flag === "sentry_attempt_resolved")
    );
    if (!sentryDown.effects.some(
      (effect) => effect.type === "setLoopFlag" && effect.flag === "sentry_down"
    )) {
      sentryDown.effects.unshift({ type: "setLoopFlag", flag: "sentry_down", value: true });
    }
  }
  const firstVictory = pack.storyEvents.find((event) => event.id === "evt_first_victory");
  if (firstVictory) {
    firstVictory.conditions = (firstVictory.conditions ?? []).filter(
      (condition) =>
        !(condition.type === "flag" && condition.flag.startsWith("sentry_attempt_")) &&
        !(condition.type === "loopFlag" && condition.flag === "sentry_attempt_resolved")
    );
  }

  const examinedAmulet = pack.storyEvents.find((event) => event.id === "evt_examined_amulet");
  if (examinedAmulet) {
    examinedAmulet.effects = examinedAmulet.effects.filter(
      (effect) =>
        !(effect.type === "setFlag" && effect.flag === "school_manaControl_known") &&
        !(effect.type === "grantAptitudeXp" && effect.school === "manaControl")
    );
  }

  addKnowledgeAction(pack, {
    id: "act_rare_magic_shelf",
    displayName: "Consult the locked magic shelf",
    description:
      "Bellhollow's study hall owns a tiny locked cabinet of real magical texts. Most villages have none. Sema keeps the key.",
    regionId: "village_bellhollow",
    repeatable: true,
    visibleIf: [{ type: "flag", flag: "wore_amulet_once", equals: true }],
    methods: [
      lessonMethod("evocation", 1, 1800),
      lessonMethod("manaControl", 1, 1800),
      ...ALL_SCHOOLS.map((school) => lessonMethod(school, 2, 2400)),
    ],
  });

  addKnowledgeAction(pack, {
    id: "act_stolen_grimoires",
    displayName: "Read the bandits' stolen grimoires",
    description:
      "Most are account books and cheap charms. A few volumes were stolen from people who knew what they were writing.",
    regionId: "bandit_camp",
    repeatable: true,
    methods: [
      lessonMethod("manaFusion", 1, 2700, [
        { type: "aptitudeAtLeast", school: "evocation", level: 1 },
        { type: "aptitudeAtLeast", school: "manaControl", level: 1 },
      ]),
      ...ALL_SCHOOLS.map((school) => lessonMethod(school, 3, 3000)),
    ],
  });

  addKnowledgeAction(pack, {
    id: "act_tower_field_library",
    displayName: "Study Vane's field library",
    description:
      "Annotated working texts, not beginner manuals. The margins assume years of fundamentals you may or may not have.",
    regionId: "wizard_tower_outer",
    repeatable: true,
    methods: ALL_SCHOOLS.map((school) => lessonMethod(school, 4, 3600)),
  });

  addKnowledgeAction(pack, {
    id: "act_vane_master_folios",
    displayName: "Read Vane's master folios",
    description:
      "The sort of books kingdoms lock away: complete advanced forms, written by people who expected the reader to survive them.",
    regionId: "wizard_tower_inner",
    repeatable: true,
    methods: ALL_SCHOOLS.map((school) => lessonMethod(school, 5, 4800)),
  });

  const generatedFlags = [
    ...Object.values(SCHOOL_DISCOVERY_FLAGS),
    ...ALL_SCHOOLS.flatMap((school) => [2, 3, 4, 5].map((tier) => tierKnowledgeFlag(school, tier))),
  ];
  pack.flagsDefined = [...new Set([...(pack.flagsDefined ?? []), ...generatedFlags])];

  addRegionReveal(pack, "evt_sentry_down", "forest_path");
  addRegionReveal(pack, "evt_camp_reveal", "wizard_tower_outer");
  addRegionReveal(pack, "evt_eavesdropped", "wizard_tower_outer");
  addRegionReveal(pack, "evt_gossip_wizard", "wizard_tower_outer");

  if (!pack.storyEvents.some((event) => event.id === "evt_map_spot_bandit_camp")) {
    pack.storyEvents.push({
      id: "evt_map_spot_bandit_camp",
      trigger: { type: "location", regionId: "forest_path" },
      conditions: [{ type: "flag", flag: "wore_amulet_once", equals: true }],
      priority: 20,
      effects: [{ type: "setFlag", flag: mapKnowledgeFlag("bandit_camp"), value: true }],
    });
  }
  if (!pack.storyEvents.some((event) => event.id === "evt_map_reveal_ritual_chamber")) {
    pack.storyEvents.push({
      id: "evt_map_reveal_ritual_chamber",
      trigger: { type: "actionPerformed", actionId: "act_crack_tower_gate_lock" },
      priority: 20,
      effects: [{ type: "setFlag", flag: mapKnowledgeFlag("wizard_tower_inner"), value: true }],
    });
  }

  return pack;
}

function patchedProloguePack(): ContentPack {
  const pack = clonePack(prologueExpansionJson);
  addRegionReveal(pack, "evt_chase_started", "orchard_gate");
  addRegionReveal(pack, "evt_old_stile", "briar_lane");
  addRegionReveal(pack, "evt_briar_lane", "creek_ford");
  addRegionReveal(pack, "evt_creek_trail_found", "fallen_oak");
  addRegionReveal(pack, "evt_fallen_oak", "amulet_hollow");
  return pack;
}

const PACK_REGISTRY: Record<string, ContentPack> = {
  core: patchedCorePack(),
  act1_kidnapping: patchedAct1Pack(),
};

export function loadContent(): ContentIndex {
  const packs = manifestJson.packs.map((id) => {
    const pack = PACK_REGISTRY[id];
    if (!pack) throw new Error(`[content] manifest lists unknown pack "${id}"`);
    return pack;
  });
  packs.push(patchedProloguePack());
  return buildContentIndex(balanceJson as BalanceConfig, packs);
}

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
  // Bellhollow is home, not a mystery. Knowing a place exists no longer means
  // the route to it is currently passable.
  const bellhollow = pack.regions?.find((region) => region.id === "village_bellhollow");
  if (bellhollow) bellhollow.mapKnownFromStart = true;

  // Magic progression has two axes now: Aptitude is practice, while each tier
  // is information. The player may fill the XP bar but cannot invent a missing
  // spell/form by grinding. Every school also requires an actual source before
  // solo study is available at all.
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

  // Loop 1 now follows the bandits through several grounded locations instead
  // of jumping directly from Orchard Row to the Hollow.
  const orchard = pack.regions?.find((region) => region.id === "orchard_row");
  if (orchard) {
    orchard.travelEdges = [{ toRegionId: "orchard_gate", baseTimeCostSec: 300 }];
    orchard.mapKnownFromStart = true;
  }

  // The kidnapping is a hard phase boundary. Once the raid happens, ordinary
  // orchard chores disappear; the player must choose how to respond.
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

  // The legacy timeout dialogue explicitly says the player stayed in the
  // orchard. Once the chase has left the orchard, the expansion pack owns the
  // equivalent generic "lost the trail" deadline instead.
  const orchardStranded = pack.storyEvents?.find((event) => event.id === "evt_orchard_stranded");
  if (orchardStranded) {
    orchardStranded.conditions = [
      ...(orchardStranded.conditions ?? []),
      { type: "loopFlag", flag: "left_orchard", equals: false },
    ];
  }

  // ---- Hollow sentry: the first real loop wall -----------------------------
  // The old action was a four-minute guaranteed victory once a prestige node
  // was bought. Now the player can attack immediately after finding the sword,
  // loses the first four real attempts, and learns the sentry's timing each
  // death. Combat Aptitude compresses the same fight on every retry.
  const sentryAction = pack.actions?.find((action) => action.id === "act_fight_bandit_sentry");
  const swordMethod = sentryAction?.methods.find((method) => method.id === "method_sword");
  if (sentryAction && swordMethod) {
    sentryAction.displayName = "Attack the Hollow sentry";
    sentryAction.description =
      "He is better than you. At first, much better. The amulet remembers every exchange even when your body does not.";
    swordMethod.requirements = (swordMethod.requirements ?? []).filter(
      (condition) => condition.type !== "muscleMemoryUpgrade"
    );
    swordMethod.primaryStat = "combatAptitude:swordplay";
    swordMethod.baseTimeCostSec = 1200;
    swordMethod.grants = (swordMethod.grants ?? []).filter(
      (grant) => !(grant.type === "setLoopFlag" && grant.flag === "sentry_down")
    );
  }

  pack.storyEvents = pack.storyEvents ?? [];
  const sentryDown = pack.storyEvents.find((event) => event.id === "evt_sentry_down");
  if (sentryDown) {
    sentryDown.conditions = [
      ...(sentryDown.conditions ?? []),
      { type: "flag", flag: "sentry_attempt_4", equals: true },
      { type: "loopFlag", flag: "sentry_attempt_resolved", equals: false },
    ];
    if (!sentryDown.effects.some(
      (effect) => effect.type === "setLoopFlag" && effect.flag === "sentry_down"
    )) {
      sentryDown.effects.unshift({ type: "setLoopFlag", flag: "sentry_down", value: true });
    }
  }
  const firstVictory = pack.storyEvents.find((event) => event.id === "evt_first_victory");
  if (firstVictory) {
    firstVictory.conditions = [
      ...(firstVictory.conditions ?? []),
      { type: "flag", flag: "sentry_attempt_4", equals: true },
      { type: "loopFlag", flag: "sentry_attempt_resolved", equals: false },
    ];
  }

  pack.dialogues = pack.dialogues ?? [];
  const defeatLines = [
    "He moves before you understand the fight has started. Your sword is in the wrong place. His knife isn't.",
    "This time you see the first feint. You even turn it. The second opens your guard. You die knowing exactly which mistake came next.",
    "You make him give ground. One step, then two. For a moment his expression changes. Then he adapts before you do.",
    "You nearly have him. He is breathing hard when the blade finds your ribs. Next time, you know where the opening is.",
  ];
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const dialogueId = `dlg_sentry_defeat_${attempt}`;
    pack.dialogues.push({
      id: dialogueId,
      pausesSim: true,
      musicCue: "stinger_death",
      lines: [
        { speaker: "narration", text: defeatLines[attempt - 1] },
        {
          speaker: "narration",
          text: "The amulet goes cold. The Hollow rushes backward around you.",
          choices: [
            {
              text: "Again.",
              effects: [
                { type: "endLoop", cause: "death", headline: "The Hollow sentry kills you." },
              ],
            },
          ],
        },
      ],
    });

    const previousFlag = attempt > 1 ? `sentry_attempt_${attempt - 1}` : null;
    const currentFlag = `sentry_attempt_${attempt}`;
    pack.storyEvents.push({
      id: `evt_sentry_defeat_${attempt}`,
      trigger: { type: "actionPerformed", actionId: "act_fight_bandit_sentry" },
      conditions: [
        ...(previousFlag ? [{ type: "flag", flag: previousFlag, equals: true } as Condition] : []),
        { type: "flag", flag: currentFlag, equals: false },
        { type: "loopFlag", flag: "sentry_attempt_resolved", equals: false },
      ],
      effects: [
        { type: "setFlag", flag: currentFlag, value: true },
        { type: "setLoopFlag", flag: "sentry_attempt_resolved", value: true },
        { type: "showDialogue", dialogueId },
      ],
      priority: 500 - attempt,
    });
  }

  // Sitting with the amulet can reveal lore, but it is no longer a magical
  // correspondence course. Mana Control needs a real source of instruction.
  const examinedAmulet = pack.storyEvents.find((event) => event.id === "evt_examined_amulet");
  if (examinedAmulet) {
    examinedAmulet.effects = examinedAmulet.effects.filter(
      (effect) =>
        !(effect.type === "setFlag" && effect.flag === "school_manaControl_known") &&
        !(effect.type === "grantAptitudeXp" && effect.school === "manaControl")
    );
  }

  // ---- Rare knowledge sources ----------------------------------------------
  // Books/tutors teach *what* comes next. Practice still supplies the XP.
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

  // Make the generated flags visible to authoring/debug tooling that consults
  // flagsDefined, even though runtime flags remain intentionally schema-light.
  const generatedFlags = [
    ...Object.values(SCHOOL_DISCOVERY_FLAGS),
    ...ALL_SCHOOLS.flatMap((school) => [2, 3, 4, 5].map((tier) => tierKnowledgeFlag(school, tier))),
    "sentry_attempt_1",
    "sentry_attempt_2",
    "sentry_attempt_3",
    "sentry_attempt_4",
  ];
  pack.flagsDefined = [...new Set([...(pack.flagsDefined ?? []), ...generatedFlags])];

  // Map knowledge is earned by story information, not by dumping every region
  // on-screen up front. Existing Act 1 beats now reveal the places they teach.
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

// Static import registry (bundlers need static paths). Main act packs are
// manifest-driven. The prologue expansion is deliberately applied after Act 1
// because it extends that act's opening route graph without duplicating ids.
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

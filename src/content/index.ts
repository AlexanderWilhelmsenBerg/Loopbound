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
import { PRACTICED_MAGIC_SENSE } from "../engine/magicInstability";
import { explorationActionId } from "../engine/modifiers";
import balanceJson from "./balance.json";
import manifestJson from "./manifest.json";
import coreJson from "./core.json";
import { composeAct1SourcePack } from "./story";
import { installMagicFieldwork } from "./magicFieldwork";
import { installGlyphStudy, shrineEdgeReady, shrineMastery } from "./glyphStudy";
import { installSkillTechniques } from "./skillTechniques";
import { installScrollQuests } from "./scrollQuests";
import { validateRepositoryContentSemantics } from "./runtimeOverrides";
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
  evocation: "Ask in Bellhollow about the dark ridge beacon.",
  glyphs: "Read Sema’s scroll, then try its repair mark at the Hollow shrine.",
  magitek: "Follow the wrong bell with Poll and see where the signal goes.",
  manaControl: "Find the old mill and follow the current beyond the wheel.",
  life: "Start at Maren’s herb bench in Bellhollow and follow the directions she gives you.",
  manaFusion: "Find a rare treatise on combining schools after learning two foundations.",
  transmutation: "Ask in Bellhollow about the damaged maker’s mark and the slate quarry.",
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
    2: "Working Syntax at the Hollow shrine",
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
    1: "The witch's first Life scroll",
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
  const discovery: Condition[] = [
    { type: "flag", flag: `magic_${school}_foundation_known`, equals: true },
  ];
  const requirements: Condition[] = [
    { type: "flag", flag: knowledgeFlag, equals: false },
    ...(school === "life" ? [{ type: "flag" as const, flag: "trail_dressing_recipe_known", equals: true }] : []),
    ...extraRequirements,
  ];
  if (tier > 1) {
    discovery.push(
      { type: "flag", flag: SCHOOL_DISCOVERY_FLAGS[school], equals: true },
      { type: "aptitudeAtLeast", school, level: tier - 1 }
    );
  }

  return {
    id: `m_learn_${school}_tier_${tier}`,
    label: TIER_LESSONS[school][tier],
    discoveredIf: discovery,
    requirements: [...discovery, ...requirements],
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

/** One Explore action per region that declares an exploration track.
 *  Generated rather than authored so the sweep's base cost has exactly one
 *  home — the region block its milestones already live in — and so an
 *  explorable region cannot ship without the verb that works it. */
function addExplorationActions(pack: ContentPack, balance: BalanceConfig): void {
  for (const region of pack.regions ?? []) {
    const exploration = region.exploration;
    if (!exploration) continue;
    addKnowledgeAction(pack, {
      id: explorationActionId(region.id),
      displayName: exploration.label ?? `Explore ${region.displayName}`,
      description: exploration.description,
      regionId: region.id,
      category: "Explore",
      exertion: "Light",
      persistence: ["persistentProgress", "persistentCompletion", "persistentMastery"],
      actionKind: "explore",
      persistentWork: {
        key: `explore_${region.id}`,
        goal: 100,
        unitsPerAction: balance.exploration.sweepYieldPercent,
      },
      repeatable: true,
      visibleIf: exploration.visibleIf,
      masteryGroup: balance.exploration.masteryGroupId,
      // Group-only on purpose. Exact-task familiarity would make re-sweeping a
      // region you have already solved a rep farm, and "better at walking this
      // particular wood" is not a thing the fiction believes in.
      taskRepGain: 0,
      methods: [
        {
          id: `m_explore_${region.id}`,
          label: "Explore",
          primaryStat: "muscleMemory:exploration",
          animationCategory: "explore",
          baseTimeCostSec: exploration.sweepBaseTimeSec,
        },
      ],
    });
  }
}

function patchedCorePack(): ContentPack {
  const pack = clonePack(coreJson);
  const bellhollow = pack.regions?.find((region) => region.id === "village_bellhollow");
  if (bellhollow) bellhollow.mapKnownFromStart = true;

  const banditCamp = pack.regions?.find((region) => region.id === "bandit_camp");
  if (banditCamp) {
    banditCamp.description =
      "Tents, a fire pit and stolen crates. If {friend} passed through here, the camp itself will have to tell you where they went next.";
  }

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

  // The mundane market generator is learned by actually trading first. Magic
  // generators are revealed by the school tiers that explicitly teach them.
  if (!pack.storyEvents.some((event) => event.id === "evt_learn_market_stall")) {
    pack.storyEvents.push({
      id: "evt_learn_market_stall",
      trigger: { type: "actionPerformed", actionId: "act_sell_herbs" },
      conditions: [{ type: "flag", flag: "generator_known_gen_village_market", equals: false }],
      effects: [
        { type: "setFlag", flag: "generator_known_gen_village_market", value: true },
        { type: "log", text: "After trading in Bellhollow, you understand how to rent and run a market stall yourself." },
      ],
      priority: 20,
    });
  }
  pack.flagsDefined = [
    ...new Set([...(pack.flagsDefined ?? []), "generator_known_gen_village_market"]),
  ];

  addExplorationActions(pack, balanceJson as BalanceConfig);

  return pack;
}

function patchedAct1Pack(): ContentPack {
  const pack = composeAct1SourcePack();

  const orchard = pack.regions?.find((region) => region.id === "orchard_row");
  if (orchard) {
    orchard.travelEdges = [{
      toRegionId: "orchard_gate",
      baseTimeCostSec: 300,
      category: "Travel",
      exertion: "Light",
      persistence: ["loopLocalPhysicalOutcome", "persistentMastery"],
    }];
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
    shadow.description = "Boots moving fast toward the treeline. Stay low. Stay quiet. Do not lose them.";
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
  pack.loreFragments = pack.loreFragments ?? [];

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
          text: "The clasp clicks shut. The stone is cold against your skin. Noon light catches on the wet roots. Nothing rewinds. You are still here.",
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

  // First discovery is a real scavenging job. After that, the character knows
  // exactly which roots the abandoned sword is under and simply retrieves it.
  // The campsite must be legitimately discovered first: the opening Hide can
  // reveal it under sentry pressure, while ordinary Hollow exploration remains
  // an alternate discovery route. A sword nobody has seen never appears merely
  // because the loop counter ticked over.
  const scavengeSword = pack.actions?.find((action) => action.id === "act_scavenge_sword");
  const scavengeMethod = scavengeSword?.methods.find((method) => method.id === "m_scavenge");
  if (scavengeSword && scavengeMethod) {
    scavengeSword.visibleIf = [
      { type: "flag", flag: "wore_amulet_once", equals: true },
      { type: "flag", flag: "hollow_campsite_known", equals: true },
      { type: "flag", flag: "known_old_campsite_sword", equals: false },
      { type: "loopFlag", flag: "has_sword", equals: false },
    ];
    scavengeMethod.grants = [
      ...(scavengeMethod.grants ?? []),
      { type: "setFlag", flag: "known_old_campsite_sword", value: true },
    ];
  }
  addKnowledgeAction(pack, {
    id: "act_get_known_sword",
    displayName: "Get sword",
    description: "You know exactly where the abandoned hunter's sword lies. No searching this time.",
    regionId: "amulet_hollow",
    category: "Gather",
    exertion: "Light",
    persistence: ["loopLocalPhysicalOutcome", "persistentMastery"],
    repeatable: false,
    visibleIf: [
      { type: "flag", flag: "wore_amulet_once", equals: true },
      { type: "flag", flag: "known_old_campsite_sword", equals: true },
      { type: "loopFlag", flag: "has_sword", equals: false },
    ],
    methods: [
      {
        id: "m_get_known_sword",
        label: "Get sword",
        primaryStat: "muscleMemory:foraging",
        animationCategory: "gather",
        baseTimeCostSec: 60,
        grants: [{ type: "setLoopFlag", flag: "has_sword", value: true }],
      },
    ],
  });

  // The west-sentry Methods are authored in story/hollow.json. Health danger,
  // continuous practice and the fixed 13,500-second Swordplay base belong to
  // content rather than an implementation-time story patch.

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

  // Reaching the camp proves only that the bandits used it. The player has to
  // investigate the tents to learn where the captive went next.
  const campReveal = pack.storyEvents.find((event) => event.id === "evt_camp_reveal");
  if (campReveal) {
    campReveal.effects = campReveal.effects.filter(
      (effect) =>
        !(effect.type === "grantJournal" && effect.topicId === "topic_wizard_trail") &&
        !(effect.type === "notable") &&
        !(effect.type === "showDialogue" && effect.dialogueId === "dlg_camp_reveal")
    );
    campReveal.effects.push(
      { type: "notable", text: "You reached the bandit camp. {friend}'s trail is somewhere in these tents." },
      { type: "showDialogue", dialogueId: "dlg_camp_needs_search" }
    );
  }

  // Listening at the fire can teach patrol habits and context, but not the
  // captive's destination. That clue must be physically found in the camp.
  const eavesdropped = pack.storyEvents.find((event) => event.id === "evt_eavesdropped");
  if (eavesdropped) {
    eavesdropped.effects = eavesdropped.effects.filter(
      (effect) => !(effect.type === "grantJournal" && effect.topicId === "topic_wizard_trail") &&
        !(effect.type === "grantLore" && effect.loreId === "lore_bandit_ledger")
    );
    if (!eavesdropped.effects.some(
      (effect) => effect.type === "grantJournal" && effect.topicId === "topic_bandit_movements"
    )) {
      eavesdropped.effects.unshift({ type: "grantJournal", topicId: "topic_bandit_movements" });
    }
  }

  // Gossip can tell you a wizard has a tower; it cannot tell you that your
  // friend was delivered there. Knowing a place exists is not the same clue.
  const gossipWizard = pack.storyEvents.find((event) => event.id === "evt_gossip_wizard");
  if (gossipWizard) {
    gossipWizard.effects = gossipWizard.effects.filter(
      (effect) => !(effect.type === "grantJournal" && effect.topicId === "topic_wizard_trail")
    );
  }

  addKnowledgeAction(pack, {
    id: "act_search_command_tent",
    displayName: "Search the command tent",
    description: "Maps, payment notes, orders. If anyone wrote down where the captive went, it will be here.",
    regionId: "bandit_camp",
    category: "Search",
    exertion: "Light",
    persistence: ["persistentCompletion"],
    actionKind: "search",
    repeatable: false,
    visibleIf: [{ type: "flag", flag: "camp_command_tent_searched", equals: false }],
    methods: [
      {
        id: "m_search_command_tent",
        label: "Search the command tent",
        primaryStat: "muscleMemory:investigation",
        animationCategory: "search",
        baseTimeCostSec: 1800,
        grants: [
          { type: "setFlag", flag: "camp_command_tent_searched", value: true },
          { type: "setFlag", flag: "camp_grimoires_found", value: true },
        ],
      },
    ],
  });

  addKnowledgeAction(pack, {
    id: "act_search_reliquary_tent",
    displayName: "Search the stolen-goods tent",
    description: "Cheap charms, old jewellery, things taken from people who probably wanted them back.",
    regionId: "bandit_camp",
    category: "Search",
    exertion: "Light",
    persistence: ["persistentCompletion"],
    actionKind: "search",
    repeatable: false,
    visibleIf: [{ type: "flag", flag: "camp_amulet_tent_searched", equals: false }],
    methods: [
      {
        id: "m_search_reliquary_tent",
        label: "Search the stolen goods",
        primaryStat: "muscleMemory:investigation",
        animationCategory: "search",
        baseTimeCostSec: 1500,
        grants: [{ type: "setFlag", flag: "camp_amulet_tent_searched", value: true }],
      },
    ],
  });

  addKnowledgeAction(pack, {
    id: "act_search_quartermaster_tent",
    displayName: "Search the quartermaster's tent",
    description: "Weapon racks, spare boots, whetstones. Better equipment than anything left in the Hollow.",
    regionId: "bandit_camp",
    category: "Search",
    exertion: "Light",
    persistence: ["loopLocalPhysicalOutcome", "persistentCompletion"],
    actionKind: "search",
    repeatable: false,
    visibleIf: [{ type: "flag", flag: "camp_better_sword_known", equals: false }],
    methods: [
      {
        id: "m_search_quartermaster_tent",
        label: "Search the weapon racks",
        primaryStat: "muscleMemory:investigation",
        animationCategory: "search",
        baseTimeCostSec: 1200,
        grants: [
          { type: "setFlag", flag: "camp_better_sword_known", value: true },
          { type: "setLoopFlag", flag: "has_better_sword", value: true },
          { type: "setLoopFlag", flag: "has_sword", value: true },
        ],
      },
    ],
  });

  addKnowledgeAction(pack, {
    id: "act_get_better_sword",
    displayName: "Get the better sword",
    description: "You remember the quartermaster's rack and the balance of the best blade on it.",
    regionId: "bandit_camp",
    category: "Gather",
    exertion: "Light",
    persistence: ["loopLocalPhysicalOutcome", "persistentMastery"],
    repeatable: false,
    visibleIf: [
      { type: "flag", flag: "camp_better_sword_known", equals: true },
      { type: "loopFlag", flag: "has_better_sword", equals: false },
    ],
    methods: [
      {
        id: "m_get_better_sword",
        label: "Get better sword",
        primaryStat: "muscleMemory:foraging",
        animationCategory: "gather",
        baseTimeCostSec: 45,
        grants: [
          { type: "setLoopFlag", flag: "has_better_sword", value: true },
          { type: "setLoopFlag", flag: "has_sword", value: true },
        ],
      },
    ],
  });

  if (!pack.loreFragments.some((fragment) => fragment.id === "lore_bandit_amulet_note")) {
    pack.loreFragments.push({
      id: "lore_bandit_amulet_note",
      title: "A Note About the Patient Stone",
      text: "A stolen antiquarian's note describes a grey stone that 'retains the lesson when flesh forgets.' The margin calls the old accounts superstition. The bandits filed it with trinkets.",
    });
  }

  pack.storyEvents.push(
    {
      id: "evt_command_tent_clue",
      trigger: { type: "actionPerformed", actionId: "act_search_command_tent" },
      effects: [
        { type: "grantJournal", topicId: "topic_wizard_trail" },
        { type: "grantLore", loreId: "lore_bandit_ledger" },
        { type: "setFlag", flag: mapKnowledgeFlag("wizard_tower_outer"), value: true },
        { type: "showDialogue", dialogueId: "dlg_camp_trail_found" },
      ],
      priority: 100,
    },
    {
      id: "evt_camp_amulet_lore",
      trigger: { type: "actionPerformed", actionId: "act_search_reliquary_tent" },
      effects: [
        { type: "grantJournal", topicId: "topic_amulet_lore" },
        { type: "grantLore", loreId: "lore_bandit_amulet_note" },
        { type: "showDialogue", dialogueId: "dlg_camp_amulet_note" },
      ],
      priority: 90,
    },
    {
      id: "evt_camp_better_sword",
      trigger: { type: "actionPerformed", actionId: "act_search_quartermaster_tent" },
      effects: [{ type: "showDialogue", dialogueId: "dlg_camp_better_sword" }],
      priority: 90,
    }
  );

  pack.dialogues.push(
    {
      id: "dlg_camp_needs_search",
      pausesSim: true,
      lines: [
        { speaker: "narration", text: "The camp is real. So are the hoofprints that brought {friend} here. But the tracks dissolve into churned mud between the tents." },
        { speaker: "narration", text: "No tower. No obvious prisoner. No convenient arrow painted on the ground. If you want the next step, you are going to have to search." },
      ],
    },
    {
      id: "dlg_camp_trail_found",
      pausesSim: true,
      lines: [
        { speaker: "narration", text: "Under a stack of payment chits you find the delivery order: one living captive, undamaged, to the basalt tower beyond the ridge." },
        { speaker: "player", text: "{friend}." },
        { speaker: "narration", text: "Now you know where they went. The tower is no longer a rumour on someone else's map." },
      ],
    },
    {
      id: "dlg_camp_amulet_note",
      pausesSim: true,
      lines: [
        { speaker: "narration", text: "Most of the stolen papers are worthless. One brittle note is not. It describes a patient stone that remembers lessons when flesh cannot." },
        { speaker: "narration", text: "You read the line twice. Then you touch the cold weight at your chest." },
      ],
    },
    {
      id: "dlg_camp_better_sword",
      pausesSim: true,
      lines: [
        { speaker: "narration", text: "Most of the rack is chipped iron. One sword is different: straight, balanced, properly sharpened. A professional blade among bandit scrap." },
        { speaker: "narration", text: "You take it. If the world rewinds, at least you will remember exactly which rack to come back to." },
      ],
    }
  );

  addKnowledgeAction(pack, {
    id: "act_rare_magic_shelf",
    displayName: "Read with Sema at the cabinet",
    description:
      "Bellhollow's study hall owns a tiny locked cabinet of real magical texts. Most villages have none. Sema keeps the key.",
    regionId: "village_bellhollow",
    category: "Study",
    exertion: "None",
    persistence: ["persistentCompletion"],
    repeatable: true,
    visibleIf: [{ type: "flag", flag: "sema_commission_known", equals: true }],
    methods: [
      {
        id: "m_open_magic_cabinet", label: "Have Sema open the cabinet",
        discoveredIf: [{ type: "loopFlag", flag: "magic_cabinet_open", equals: false }],
        requirements: [{ type: "resourceAtLeast", resourceId: "sema_archive_key", amount: 1 }],
        lockedHint: "Sema’s cabinet key from this loop",
        primaryStat: "instruction:magic-foundation", animationCategory: "study_solo",
        baseTimeCostSec: 300, mastery: { taskRepGain: 0, groupRepGain: 0 },
        grants: [
          { type: "setFlag", flag: "magic_cabinet_seen", value: true },
          { type: "setFlag", flag: "magic_single_scroll_cabinet_seen", value: true },
          { type: "setLoopFlag", flag: "magic_cabinet_open", value: true },
        ],
      },
    ],
  });

  addKnowledgeAction(pack, {
    id: "act_find_sema_reference_scrolls",
    displayName: "Ask Sema where the other scrolls went",
    description: "The other schools left their workings where people needed them. Sema remembers a beacon, a mill and a green thread at a fork in the forest.",
    regionId: "village_bellhollow",
    category: "Social",
    exertion: "None",
    persistence: ["persistentCompletion"],
    repeatable: false,
    visibleIf: [
      { type: "flag", flag: "magic_glyphs_foundation_known", equals: true },
      { type: "flag", flag: "magic_reference_scrolls_seen", equals: false },
    ],
    methods: [{
      id: "m_find_sema_reference_scrolls", label: "Ask Sema where to keep reading",
      primaryStat: "instruction:fieldwork", animationCategory: "study_solo",
      baseTimeCostSec: 300, mastery: { taskRepGain: 0, groupRepGain: 0 },
      grants: [
        { type: "setFlag", flag: "magic_reference_scrolls_seen", value: true },
        { type: "setFlag", flag: "magic_reference_sources_modern", value: true },
      ],
    }],
  });

  addKnowledgeAction(pack, {
    id: "act_sema_reference_scrolls",
    displayName: "Read Sema’s old annotations",
    description: "Sema kept his old catalogue beside a set of marginal notes. They say where the workings were tried and who might still remember them.",
    regionId: "village_bellhollow",
    category: "Study",
    exertion: "None",
    persistence: ["persistentCompletion"],
    repeatable: false,
    visibleIf: [{ type: "flag", flag: "magic_reference_sources_legacy", equals: true }],
    methods: [{
      id: "m_read_sema_old_annotations",
      label: "Copy the names beside the entries",
      primaryStat: "instruction:magic-foundation",
      animationCategory: "study_solo",
      baseTimeCostSec: 600,
      mastery: { taskRepGain: 0, groupRepGain: 0 },
      requirements: [
        { type: "resourceAtLeast", resourceId: "sema_archive_key", amount: 1 },
        { type: "loopFlag", flag: "magic_cabinet_open", equals: true },
      ],
      lockedHint: "Sema’s open cabinet and permission for this visit",
    }],
  });
  (pack.journalTopics ??= []).push({
    id: "topic_sema_reading_table_leads",
    category: "intel",
    title: "Names beside the old workings",
    entryText: "Sema’s notes name the beacon watchkeeper, the miller’s apprentice, and Poll. Ask what went wrong at each site before trying to make a mark of your own.",
  });
  pack.storyEvents.push({
    id: "evt_read_sema_old_annotations", trigger: { type: "actionPerformed", actionId: "act_sema_reference_scrolls" },
    effects: [{ type: "grantJournal", topicId: "topic_sema_reading_table_leads" }],
  });

  addKnowledgeAction(pack, {
    id: "act_follow_maren_to_fallen_birch",
    displayName: "Look for Maren’s fallen birch",
    description: "Follow the spring downhill and check both sides of each deadfall. Maren remembers a birch lying across the damp bank.",
    regionId: "amulet_hollow",
    category: "Search",
    exertion: "Light",
    persistence: ["persistentProgress", "persistentCompletion"],
    repeatable: true,
    visibleIf: [
      { type: "flag", flag: "mycology_curriculum_known", equals: true },
      { type: "flag", flag: "found_hollow_herbs", equals: false },
    ],
    methods: [{
      id: "m_follow_maren_landmark", label: "Look downhill from the spring",
      primaryStat: "instruction:fieldwork", animationCategory: "explore",
      baseTimeCostSec: 1200, mastery: { taskRepGain: 0, groupRepGain: 0 },
    }],
    persistentWork: {
      key: "work_maren_fallen_birch",
      goal: 100,
      unitsPerAction: 100,
      completionEffects: [{ type: "setFlag", flag: "found_hollow_herbs", value: true }],
    },
  });
  pack.storyEvents.push({
    id: "evt_maren_fallen_birch", trigger: { type: "actionPerformed", actionId: "act_follow_maren_to_fallen_birch" },
    effects: [
      { type: "grantJournal", topicId: "poi_hollow_herb_banks" },
      { type: "log", text: "The birch lies across the damp bank. Different caps grow on each side of the trunk." },
    ],
  });

  const firstRepair = lessonMethod("glyphs", 1, 1500);
  const repairGrants: NonNullable<ActionMethod["grants"]> = [
    { type: "setFlag", flag: "school_glyphs_known", value: true },
    { type: "aptitudeXp", school: "glyphs", amount: 12, sourceType: "appliedUse" },
  ];
  addKnowledgeAction(pack, {
    id: "act_practice_first_shrine_glyph",
    displayName: "Try Sema’s repair mark",
    description: "Follow Sema’s sketch west of the spring and find the three standing stones. The line on a cracked chip of slate pulls against your fingers as you copy it.",
    regionId: "amulet_hollow",
    category: "Study",
    exertion: "Light",
    persistence: ["persistentProgress", "persistentCompletion"],
    repeatable: false,
    visibleIf: [
      { type: "flag", flag: "magic_glyphs_foundation_known", equals: true },
      { type: "flag", flag: "school_glyphs_known", equals: false },
      { type: "loopFlag", flag: "sentry_hunt_active", equals: false },
    ],
    methods: [
      {
        ...firstRepair,
        id: "m_try_shrine_repair",
        label: "Copy the repair across the break",
        primaryStat: "instruction:fieldwork",
        mastery: { taskRepGain: 0, groupRepGain: 0 },
        grants: [{ type: "magicInstability", delta: 72 }, ...repairGrants],
      },
      {
        ...firstRepair,
        id: "m_try_shrine_repair_open_hand",
        label: "Lift your hand as the line settles",
        primaryStat: "instruction:fieldwork",
        baseTimeCostSec: 2100,
        mastery: { taskRepGain: 0, groupRepGain: 0 },
        discoveredIf: [
          { type: "skillKnown", skillId: "magic_sense" },
          { type: "skillAtLeast", skillId: "magic_sense", competence: PRACTICED_MAGIC_SENSE },
        ],
        grants: [{ type: "magicInstability", delta: 30 }, ...repairGrants],
      },
    ],
  });
  pack.storyEvents.push({
    id: "evt_glyph_first_repair", trigger: { type: "actionPerformed", actionId: "act_practice_first_shrine_glyph" },
    effects: [
      { type: "grantJournal", topicId: "poi_hollow_shrine" },
      { type: "grantJournal", topicId: "topic_glyph_first_repair" },
    ], priority: 50,
  });

  addKnowledgeAction(pack, {
    id: "act_watch_hollow_shrine_glyphs",
    displayName: "Trace the shrine’s weathered marks",
    description: "Use the shallow copies to find the forward branch. Chalk it and watch what holds the split shut. Heat from a live trace glazes the thin edge of the stone.",
    regionId: "amulet_hollow",
    category: "Study",
    exertion: "Light",
    persistence: ["loopLocalPhysicalOutcome", "persistentCompletion"],
    repeatable: false,
    visibleIf: [
      { type: "journalTopic", topicId: "poi_hollow_shrine" },
      { type: "flag", flag: "magic_glyphs_foundation_known", equals: true },
      { type: "flag", flag: "school_glyphs_known", equals: true },
      shrineMastery,
      { type: "flag", flag: "glyph_shrine_trace_known", equals: false },
      { type: "journalTopic", topicId: "topic_glyph_margin" },
      { type: "loopFlag", flag: "sentry_hunt_active", equals: false },
    ],
    methods: [{
      discoveredIf: [shrineMastery],
      id: "m_watch_hollow_shrine_glyphs", label: "Trace both marks across the crack",
      primaryStat: "instruction:fieldwork", animationCategory: "study_solo",
      baseTimeCostSec: 1500, mastery: { taskRepGain: 0, groupRepGain: 0 },
      requirements: shrineEdgeReady,
      grants: [
        { type: "magicInstability", delta: 42 },
        { type: "setFlag", flag: "glyph_shrine_trace_known", value: true },
        { type: "setLoopFlag", flag: "glyph_shrine_edge_spent", value: true },
        { type: "aptitudeXp", school: "glyphs", amount: 27, sourceType: "appliedUse" },
      ],
    }],
  });
  (pack.journalTopics ??= []).push({
    id: "topic_glyph_shrine_trace", title: "Hold closes against the split", category: "intel",
    entryText: "The forward branch stayed lit while the stone held shut. That's Hold. Heat glazed the thin edge where the small warning begins. Return when the edge is whole and follow that warning to the far face.",
  });
  pack.storyEvents.push({
    id: "evt_glyph_shrine_trace", trigger: { type: "actionPerformed", actionId: "act_watch_hollow_shrine_glyphs" },
    effects: [{ type: "grantJournal", topicId: "topic_glyph_shrine_trace" }], priority: 50,
  });

  addKnowledgeAction(pack, {
    id: "act_clean_hollow_shrine_glyphs",
    displayName: "Wash the spent chalk off the shrine",
    description: "Fresh water lifts the chalk from the crack. The stone has to dry before it will take a clean mark.",
    regionId: "amulet_hollow",
    category: "Utility",
    exertion: "Light",
    persistence: ["loopLocalPhysicalOutcome"],
    repeatable: true,
    visibleIf: [
      { type: "loopFlag", flag: "glyph_shrine_chalk_spent", equals: true },
      { type: "loopFlag", flag: "glyph_shrine_edge_spent", equals: false },
      { type: "loopFlag", flag: "sentry_hunt_active", equals: false },
    ],
    methods: [{
      id: "m_wash_spent_shrine_chalk",
      label: "Rinse the stone and let it dry",
      primaryStat: "instruction:fieldwork",
      animationCategory: "gather",
      baseTimeCostSec: 600,
      mastery: { taskRepGain: 0, groupRepGain: 0 },
      costs: [{ resourceId: "water_portion", amount: 1 }],
      grants: [{ type: "setLoopFlag", flag: "glyph_shrine_chalk_spent", value: false }],
    }],
  });

  const weatheredMark = lessonMethod("glyphs", 2, 2400);
  addKnowledgeAction(pack, {
    id: "act_read_hollow_shrine_glyphs",
    displayName: "Read the weathered shrine glyphs",
    description: "On an untouched edge, put Join across the split, Hold against it, and Release on the return. Lift your hand and see what remains joined after the light goes out.",
    regionId: "amulet_hollow",
    category: "Study",
    exertion: "Light",
    persistence: ["loopLocalPhysicalOutcome", "persistentCompletion"],
    repeatable: false,
    visibleIf: [
      { type: "journalTopic", topicId: "poi_hollow_shrine" },
      { type: "flag", flag: "magic_glyphs_foundation_known", equals: true },
      shrineMastery,
      { type: "flag", flag: "magic_glyphs_tier_2_known", equals: false },
      { type: "journalTopic", topicId: "topic_glyph_release" },
      { type: "loopFlag", flag: "sentry_hunt_active", equals: false },
    ],
    methods: [{
      ...weatheredMark,
      label: "Work Join, Hold and Release in order",
      requirements: [...shrineEdgeReady, ...(weatheredMark.requirements ?? [])],
      lockedHint: "practical Glyphs I from Schools",
      grants: [
        { type: "magicInstability", delta: 44 }, ...(weatheredMark.grants ?? []),
        { type: "setLoopFlag", flag: "glyph_shrine_edge_spent", value: true },
        { type: "aptitudeXp", school: "glyphs", amount: 90, sourceType: "appliedUse" },
      ],
    }],
  });
  (pack.journalTopics ??= []).push({
    id: "topic_glyph_words_joined", title: "Three words in one working", category: "intel",
    entryText: "When you released the pull, the stone stayed joined and the light went out. The three strokes can hold a repair together. Check Schools to see which form you can practise before taking another inscription to Sema.",
  });
  pack.storyEvents.push({
    id: "evt_join_hollow_glyph_words",
    trigger: { type: "actionPerformed", actionId: "act_read_hollow_shrine_glyphs" },
    effects: [{ type: "grantJournal", topicId: "topic_glyph_words_joined" }],
  });

  addKnowledgeAction(pack, {
    id: "act_stolen_grimoires",
    displayName: "Read the bandits' stolen grimoires",
    description:
      "Most are account books and cheap charms. The stolen volumes pick up where the second forms leave off. Master one in Schools to follow the writing.",
    regionId: "bandit_camp",
    category: "Study",
    exertion: "None",
    persistence: ["persistentCompletion"],
    repeatable: true,
    visibleIf: [{ type: "flag", flag: "camp_grimoires_found", equals: true }],
    methods: ALL_SCHOOLS.map((school) => lessonMethod(school, 3, 3000)),
  });

  addKnowledgeAction(pack, {
    id: "act_tower_field_library",
    displayName: "Study Vane's field library",
    description:
      "Vane’s notes begin halfway through a working. Master the earlier forms in Schools before trying to follow his hand.",
    regionId: "wizard_tower_outer",
    category: "Study",
    exertion: "None",
    persistence: ["persistentCompletion"],
    repeatable: true,
    methods: ALL_SCHOOLS.map((school) => lessonMethod(school, 4, 3600)),
  });

  addKnowledgeAction(pack, {
    id: "act_vane_master_folios",
    displayName: "Read Vane's master folios",
    description:
      "The folios begin with exercises from the field library. Master one of those forms in Schools to follow the next steps.",
    regionId: "wizard_tower_inner",
    category: "Study",
    exertion: "None",
    persistence: ["persistentCompletion"],
    repeatable: true,
    methods: ALL_SCHOOLS.map((school) => lessonMethod(school, 5, 4800)),
  });

  const generatedFlags = [
    ...Object.values(SCHOOL_DISCOVERY_FLAGS),
    ...ALL_SCHOOLS.flatMap((school) => [2, 3, 4, 5].map((tier) => tierKnowledgeFlag(school, tier))),
    "known_old_campsite_sword",
    "camp_command_tent_searched",
    "camp_amulet_tent_searched",
    "camp_better_sword_known",
    "camp_grimoires_found",
    "magic_reference_sources_legacy",
    "magic_reference_sources_modern",
    "glyph_shrine_trace_known",
  ];
  pack.flagsDefined = [...new Set([...(pack.flagsDefined ?? []), ...generatedFlags])];

  addRegionReveal(pack, "evt_sentry_down", "forest_path");
  // Reaching the camp no longer reveals the tower. The command-tent clue does.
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

  pack.storyEvents.push({
    id: "evt_magic_cabinet_opened",
    trigger: { type: "actionPerformed", actionId: "act_rare_magic_shelf" },
    conditions: [{ type: "loopFlag", flag: "magic_cabinet_open", equals: true }],
    effects: [{ type: "showDialogue", dialogueId: "dlg_magic_cabinet_opened" }], priority: 50,
  });
  // Prior playtest saves keep their catalogue and any already learned formulas.
  pack.storyEvents.push({
    id: "evt_legacy_reference_sources", trigger: { type: "stateRestored" },
    conditions: [
      { type: "flag", flag: "magic_reference_scrolls_seen", equals: true },
      { type: "flag", flag: "magic_reference_sources_modern", equals: false },
      { type: "flag", flag: "magic_reference_sources_legacy", equals: false },
    ],
    effects: [{ type: "setFlag", flag: "magic_reference_sources_legacy", value: true }],
    priority: 25,
  });
  for (const action of pack.actions ?? []) {
    if (action.id.startsWith("act_read_magic_foundation_") && action.id !== "act_read_magic_foundation_glyphs") {
      action.visibleIf = [{ type: "flag", flag: "magic_reference_sources_legacy", equals: true }];
      if (action.id === "act_read_magic_foundation_life") {
        action.visibleIf.push({ type: "flag", flag: "trail_dressing_recipe_known", equals: true });
      }
    }
  }
  for (const action of pack.actions ?? []) {
    if (action.regionId === "bandit_camp" && !["act_infiltrate_bandit_camp", "act_camp_guarded_approach"].includes(action.id)) {
      action.visibleIf = [...(action.visibleIf ?? []), { type: "loopFlag", flag: "camp_infiltrated", equals: true }];
    }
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

const corePack = patchedCorePack();
const act1Pack = patchedAct1Pack();
installScrollQuests(corePack, act1Pack);
installMagicFieldwork(act1Pack);
installGlyphStudy(act1Pack);
installSkillTechniques(corePack, act1Pack);

// Absolute Act I appointments belong to the timed loop. The orchard's raid
// and stranded scenes already carry the inverse flag and run in the opening.
for (const event of act1Pack.storyEvents ?? []) {
  if (event.trigger.type !== "inLoopBoundary" && event.trigger.type !== "inLoopTimeAtLeast") continue;
  if (event.conditions?.some((c) => c.type === "flag" && c.flag === "wore_amulet_once")) continue;
  event.conditions = [
    ...(event.conditions ?? []),
    { type: "flag", flag: "wore_amulet_once", equals: true },
  ];
}

const PACK_REGISTRY: Record<string, ContentPack> = {
  core: corePack,
  act1_kidnapping: act1Pack,
};

export function loadContent(): ContentIndex {
  const packs = manifestJson.packs.map((id) => {
    const pack = PACK_REGISTRY[id];
    if (!pack) throw new Error(`[content] manifest lists unknown pack "${id}"`);
    return pack;
  });
  packs.push(patchedProloguePack());
  return validateRepositoryContentSemantics(buildContentIndex(balanceJson as BalanceConfig, packs));
}

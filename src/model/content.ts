import type { FlagValue, LoopEndCause, SchoolId } from "./types";

// ---------------------------------------------------------------------------
// Content-pack schema (spec §9).
//
// Everything narrative and most mechanics are authored as data validated by
// these types. Adding an Act, region, NPC, spell, generator or story event is
// a content edit, never an engine change. The trigger/condition/effect
// vocabulary below is the deliberately generous primitive set of §9.2; if a
// new primitive is ever needed it is a single registry addition in
// EventEngine.ts, not a rewrite.
// ---------------------------------------------------------------------------

// ---- requirements & conditions --------------------------------------------

export type Condition =
  | { type: "flag"; flag: string; equals: FlagValue } // persistent GameState.flags
  | { type: "loopFlag"; flag: string; equals: FlagValue } // LoopState.worldState
  | { type: "aptitudeAtLeast"; school: SchoolId; level: number }
  | { type: "aptitudeBelow"; school: SchoolId; level: number }
  | { type: "journalTopic"; topicId: string }
  | { type: "loopNumberAtLeast"; loop: number }
  | { type: "resourceAtLeast"; resourceId: string; amount: number }
  | { type: "muscleMemoryUpgrade"; upgradeId: string; level: number }
  | { type: "journalTopicCountAtLeast"; prefix: string; count: number };

// ---- story events (§9.2) ---------------------------------------------------

export type Trigger =
  | { type: "loopStart" }
  | { type: "location"; regionId: string }
  | { type: "actionPerformed"; actionId: string }
  | { type: "flagSet"; flag: string }
  | { type: "inLoopTimeAtLeast"; sec: number } // nested deadlines, e.g. "bandits catch up"
  | { type: "resourceThreshold"; resourceId: string; amount: number }
  | { type: "aptitudeAtLeast"; school: SchoolId; level: number };

export type Effect =
  | { type: "setFlag"; flag: string; value: FlagValue } // persistent
  | { type: "setLoopFlag"; flag: string; value: FlagValue } // wiped on reset
  | { type: "showDialogue"; dialogueId: string }
  | { type: "grantLore"; loreId: string }
  | { type: "grantJournal"; topicId: string }
  | { type: "unlockAction"; actionId: string } // this loop
  | { type: "unlockRegion"; regionId: string } // permanent
  | { type: "grantResource"; resourceId: string; amount: number }
  | { type: "grantAptitudeXp"; school: SchoolId; amount: number; sourceType: XpSourceType }
  /** Clamp an attempted level-up at a knowledge boundary. Raw practice can fill
   *  the bar, but a tutor/book/spell must be known before the tier can stick. */
  | { type: "gateAptitudeTier"; school: SchoolId; tier: number }
  | { type: "grantMuscleMemory"; points: number }
  | { type: "grantRecipe"; recipeId: string }
  | { type: "endLoop"; cause: LoopEndCause; headline: string }
  | { type: "log"; text: string }
  | { type: "notable"; text: string }
  | { type: "playMusicCue"; cueId: string }
  | { type: "achievement"; id: string };

export interface StoryEvent {
  id: string;
  trigger: Trigger;
  conditions?: Condition[];
  effects: Effect[];
  /** false (default): fires at most once per loop. Gate with persistent flags for once-ever. */
  repeatable?: boolean;
  priority?: number; // higher first when several fire on the same evaluation
}

// ---- dialogue (§9.3) --------------------------------------------------------

export interface DialogueChoice {
  text: string;
  effects?: Effect[];
  conditions?: Condition[]; // hidden unless met (climax "argument" options)
}

export interface DialogueLine {
  speaker: string; // "narration" | "player" | npcId
  text: string;
  choices?: DialogueChoice[];
}

export interface Dialogue {
  id: string;
  pausesSim?: boolean; // scripted beats pause the clock; most dialogue doesn't
  musicCue?: string;
  lines: DialogueLine[];
  loopVariants?: {
    condition: Condition;
    overrideLineIndex: number;
    text: string;
  }[];
}

// ---- actions (§7.7) ---------------------------------------------------------

export type XpSourceType = "instruction" | "dedicatedStudy" | "appliedUse" | "passiveExposure";

export type Grant =
  | { type: "muscleMemoryReps"; repId: string; amount: number }
  | { type: "aptitudeXp"; school: SchoolId; amount: number; sourceType: XpSourceType }
  | { type: "resource"; resourceId: string; amount: number }
  | { type: "setLoopFlag"; flag: string; value: FlagValue }
  | { type: "setFlag"; flag: string; value: FlagValue };

export interface ActionMethod {
  id: string;
  label: string;
  requirements?: Condition[];
  /** "muscleMemory:<repId>", "combatAptitude:<skill>" or "aptitude:<school>"
   *  drives growth/time compression and sprite animation (§7.7). */
  primaryStat: string;
  animationCategory: string;
  baseTimeCostSec: number;
  costs?: { resourceId: string; amount: number }[];
  grants?: Grant[];
  /** Solved-puzzle support (§7.7): binary, permanent, cross-loop shortcut. */
  onceSolvedFlag?: string;
  onceSolvedTimeCostSec?: number;
}

export interface ActionDef {
  id: string;
  displayName: string;
  description?: string;
  regionId: string;
  /** Hidden until an event applies unlockAction (loop-scoped reveal). */
  hidden?: boolean;
  visibleIf?: Condition[];
  repeatable?: boolean; // default true; false => once per loop
  /** Ties this action to a deposit: a "search" raises what the ground will
   *  yield this loop, a "gather" draws that down. Absent => an ordinary action. */
  depositId?: string;
  actionKind?: "search" | "gather";
  methods: ActionMethod[];
}

// ---- deposits: what a region holds, and how much of it you can find ---------

/** A findable resource in a region. You must search before you can gather, and
 *  each further search this loop raises the cap — for a steeper price. */
export interface DepositDef {
  id: string;
  regionId: string;
  resourceId: string;
  displayName: string;
  /** Findable with no searching this loop, once permanently discovered. */
  baseCapPerLoop: number;
  /** Added to this loop's cap by each completed search. */
  capPerSearch: number;
  /** Ceiling on searches per loop; the rising time cost does the rest. */
  maxSearchesPerLoop?: number;
  /** Permanent flag set the first time this deposit is found — the "clue"
   *  that lets later loops skip straight to gathering. */
  discoveredFlag: string;
}

// ---- regions / route graph (§6.6, §9.5) -------------------------------------

export interface TravelEdge {
  toRegionId: string;
  baseTimeCostSec: number;
}

export interface RegionDef {
  id: string;
  displayName: string;
  description: string;
  startingRegion?: boolean;
  /** Where loop 1 begins, before the amulet is ever worn (the prologue). */
  prologueStartingRegion?: boolean;
  /** The protagonist already knows this place exists before learning any route intel. */
  mapKnownFromStart?: boolean;
  unlockCondition?: Condition[]; // OR'd with PersistentProgress.unlockedRegions
  unlockHint?: string; // shown when a known route is not currently passable
  travelEdges: TravelEdge[];
  generatorsAvailable: string[];
  musicCue?: string;
}

// ---- generators (§7.2) ------------------------------------------------------

export interface GeneratorDef {
  id: string;
  displayName: string;
  description: string;
  school?: SchoolId;
  unlock?: Condition[];
  baseCost: { resourceId: string; amount: number }[];
  costGrowth: number; // cost = base * growth^owned
  /** Output per in-loop second per owned unit. */
  outputs: { resourceId: string; ratePerSec: number }[];
  /** Converter inputs per in-loop second per owned unit; production idles when unpaid. */
  inputs?: { resourceId: string; ratePerSec: number }[];
  boost?: { multiplier: number; durationLoopSec: number; label: string };
}

// ---- resources --------------------------------------------------------------

export interface ResourceDef {
  id: string;
  displayName: string;
  icon: string; // emoji/glyph accent
  startAmount?: number;
  showFromStart?: boolean;
}

// ---- schools ---------------------------------------------------------------

export interface SchoolTier {
  tier: number;
  title: string;
  unlockText: string;
  /** Information required to cross into this tier. Practice alone stops at the boundary. */
  knowledgeFlag?: string;
  /** Human-readable source/lesson shown when the XP bar is knowledge-capped. */
  knowledgeHint?: string;
  unlocksActions?: string[];
  unlocksGenerators?: string[];
}

export interface SchoolDef {
  id: SchoolId;
  displayName: string;
  color: string;
  verb: string;
  description: string;
  /** Study locked until met — schools must be discovered in the world first. */
  unlockCondition?: Condition[];
  unlockHint?: string;
  studyActionLabel: string;
  studyXpPerLoopSec: number; // before sourceType/upgrade multipliers
  /** Design/tuning reference only, never shown as a promise (spec §8). */
  estimatedLoopsToMaxTier: number;
  tiers: SchoolTier[];
}

// ---- muscle-memory tree (§6.4) ----------------------------------------------

export type UpgradeEffect =
  | { kind: "timeMult"; appliesTo: string; perLevel: number } // appliesTo: "category:<anim>" | "stat:<primaryStat>" | "travel" | "all"
  | { kind: "yieldMult"; resourceId: string; perLevel: number }
  | { kind: "xpMult"; school: SchoolId | "all"; perLevel: number };

export interface MuscleMemoryUpgrade {
  id: string;
  displayName: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costGrowth: number;
  effects: UpgradeEffect[];
  requires?: { upgradeId: string; level: number }[];
  group: string; // visual grouping in the tree screen
}

// ---- misc content ------------------------------------------------------------

export interface NpcDef {
  id: string;
  name: string;
  role: "best_friend" | "antagonist" | "minor";
  gender?: "opposite_of_player" | "boy" | "girl" | "none";
}

export interface LoreFragment {
  id: string;
  title: string;
  text: string;
}

export interface JournalTopicDef {
  id: string;
  category: "intel" | "lore" | "people" | "places";
  title: string;
  entryText: string;
}

// ---- balance ------------------------------------------------------------------

export interface BalanceConfig {
  /** 1 real second = timeScale in-loop seconds. */
  timeScale: number;
  doomClockTotalSec: number;
  offlineCapRealSec: number;
  autosaveIntervalRealSec: number;
  xpSourceMultipliers: Record<XpSourceType, number>;
  aptitude: { xpBase: number; xpGrowth: number; timeCompressionPerLevel: number };
  muscleMemory: {
    repPointBase: number; // per-action points ~ base * sqrt(repsThisLoop)
    lifetimeSoftCap: number; // diminishing: /(1 + lifetimeReps/softCap)
  };
  /** Search-before-gather tuning. */
  search: {
    /** Each further search this loop costs baseTime * growth^searchesSoFar. */
    timeGrowth: number;
    defaultMaxSearchesPerLoop: number;
  };
  loopHistoryCap: number;
}

// ---- pack & index ---------------------------------------------------------------

export interface ContentPack {
  packId: string;
  version: number;
  minEngineVersion?: number;
  npcs?: NpcDef[];
  resources?: ResourceDef[];
  regions?: RegionDef[];
  actions?: ActionDef[];
  generators?: GeneratorDef[];
  schools?: SchoolDef[];
  muscleMemoryUpgrades?: MuscleMemoryUpgrade[];
  storyEvents?: StoryEvent[];
  dialogues?: Dialogue[];
  loreFragments?: LoreFragment[];
  journalTopics?: JournalTopicDef[];
  deposits?: DepositDef[];
  flagsDefined?: string[];
}

export interface ContentIndex {
  packs: string[];
  balance: BalanceConfig;
  npcs: Record<string, NpcDef>;
  resources: Record<string, ResourceDef>;
  regions: Record<string, RegionDef>;
  actions: Record<string, ActionDef>;
  generators: Record<string, GeneratorDef>;
  schools: Record<SchoolId, SchoolDef>;
  muscleMemoryUpgrades: Record<string, MuscleMemoryUpgrade>;
  storyEvents: StoryEvent[];
  dialogues: Record<string, Dialogue>;
  loreFragments: Record<string, LoreFragment>;
  journalTopics: Record<string, JournalTopicDef>;
  deposits: Record<string, DepositDef>;
}

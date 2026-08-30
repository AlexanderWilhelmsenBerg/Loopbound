import type { FlagValue, LoopEndCause, SchoolId } from "./types";

// ---------------------------------------------------------------------------
// Content-pack schema (spec §9).
// ---------------------------------------------------------------------------

export type Condition =
  | { type: "flag"; flag: string; equals: FlagValue }
  | { type: "loopFlag"; flag: string; equals: FlagValue }
  | { type: "aptitudeAtLeast"; school: SchoolId; level: number }
  | { type: "aptitudeBelow"; school: SchoolId; level: number }
  | { type: "journalTopic"; topicId: string }
  | { type: "loopNumberAtLeast"; loop: number }
  | { type: "resourceAtLeast"; resourceId: string; amount: number }
  | { type: "muscleMemoryUpgrade"; upgradeId: string; level: number }
  | { type: "journalTopicCountAtLeast"; prefix: string; count: number };

export type Trigger =
  | { type: "loopStart" }
  | { type: "location"; regionId: string }
  | { type: "actionPerformed"; actionId: string }
  | { type: "flagSet"; flag: string }
  | { type: "inLoopTimeAtLeast"; sec: number }
  | { type: "resourceThreshold"; resourceId: string; amount: number }
  | { type: "aptitudeAtLeast"; school: SchoolId; level: number };

export type Effect =
  | { type: "setFlag"; flag: string; value: FlagValue }
  | { type: "setLoopFlag"; flag: string; value: FlagValue }
  | { type: "showDialogue"; dialogueId: string }
  | { type: "grantLore"; loreId: string }
  | { type: "grantJournal"; topicId: string }
  | { type: "unlockAction"; actionId: string }
  | { type: "unlockRegion"; regionId: string }
  | { type: "grantResource"; resourceId: string; amount: number }
  | { type: "grantAptitudeXp"; school: SchoolId; amount: number; sourceType: XpSourceType }
  | { type: "grantMuscleMemory"; points: number }
  | { type: "grantRecipe"; recipeId: string }
  | { type: "gateAptitudeTier"; school: SchoolId; tier: number }
  | { type: "endLoop"; cause: LoopEndCause; headline: string }
  | { type: "log"; text: string }
  | { type: "notable"; text: string }
  | { type: "playMusicCue"; cueId: string }
  | { type: "achievement"; id: string };

export interface StoryEvent {
  id: string;
  /** Optional human-readable name used by the activity log/admin UI. */
  displayName?: string;
  trigger: Trigger;
  conditions?: Condition[];
  effects: Effect[];
  repeatable?: boolean;
  priority?: number;
}

export interface DialogueChoice {
  text: string;
  effects?: Effect[];
  conditions?: Condition[];
}

export interface DialogueLine {
  speaker: string;
  text: string;
  choices?: DialogueChoice[];
}

export interface Dialogue {
  id: string;
  pausesSim?: boolean;
  musicCue?: string;
  lines: DialogueLine[];
  loopVariants?: {
    condition: Condition;
    overrideLineIndex: number;
    text: string;
  }[];
}

export type XpSourceType = "instruction" | "dedicatedStudy" | "appliedUse" | "passiveExposure";

export type Grant =
  | { type: "muscleMemoryReps"; repId: string; amount: number }
  | { type: "aptitudeXp"; school: SchoolId; amount: number; sourceType: XpSourceType }
  | { type: "resource"; resourceId: string; amount: number }
  | { type: "setLoopFlag"; flag: string; value: FlagValue }
  | { type: "setFlag"; flag: string; value: FlagValue };

export interface ContinuousPracticeDef {
  repId: string;
  repsPerLoopSec: number;
  failure?: {
    baseSurvivalSec: number;
    masteryExponent: number;
    headline: string;
  };
}

/** Optional per-method override for the automatic mastery framework. */
export interface MethodMasteryDef {
  /** Stable id for the exact task. Defaults to the action id. */
  taskId?: string;
  /** Broad family such as gathering, woodcraft, combat or stealth. */
  groupId?: string;
  /** Repetitions awarded to exact-task familiarity on completion. */
  taskRepGain?: number;
  /** Repetitions awarded to broad familiarity on completion. Keep this lower. */
  groupRepGain?: number;
}

export interface ActionMethod {
  id: string;
  label: string;
  requirements?: Condition[];
  primaryStat: string;
  animationCategory: string;
  baseTimeCostSec: number;
  costs?: { resourceId: string; amount: number }[];
  grants?: Grant[];
  /** Long actions can teach continuously even when the player dies before finishing. */
  practice?: ContinuousPracticeDef;
  /** Optional override of the action's mastery family/rates. */
  mastery?: MethodMasteryDef;
  /** Once committed, the action cannot be safely cancelled. */
  committed?: boolean;
  onceSolvedFlag?: string;
  onceSolvedTimeCostSec?: number;
}

export interface ActionDef {
  id: string;
  displayName: string;
  description?: string;
  regionId: string;
  hidden?: boolean;
  visibleIf?: Condition[];
  repeatable?: boolean;
  depositId?: string;
  actionKind?: "search" | "gather";
  /** Broad skill family. The exact task still learns independently. */
  masteryGroup?: string;
  /** Stable exact-task id. Defaults to this action id. */
  taskMasteryId?: string;
  /** Optional completion gains; balance defaults are used when omitted. */
  taskRepGain?: number;
  groupRepGain?: number;
  methods: ActionMethod[];
}

export interface DepositDef {
  id: string;
  regionId: string;
  resourceId: string;
  displayName: string;
  baseCapPerLoop: number;
  capPerSearch: number;
  maxSearchesPerLoop?: number;
  discoveredFlag: string;
}

export interface TravelEdge {
  toRegionId: string;
  baseTimeCostSec: number;
}

export interface RegionDef {
  id: string;
  displayName: string;
  description: string;
  startingRegion?: boolean;
  prologueStartingRegion?: boolean;
  mapKnownFromStart?: boolean;
  /** Editable world-map coordinates in the 1200x700 logical map canvas. */
  mapPosition?: { x: number; y: number };
  unlockCondition?: Condition[];
  unlockHint?: string;
  travelEdges: TravelEdge[];
  generatorsAvailable: string[];
  musicCue?: string;
}

export interface GeneratorDef {
  id: string;
  displayName: string;
  description: string;
  school?: SchoolId;
  unlock?: Condition[];
  baseCost: { resourceId: string; amount: number }[];
  costGrowth: number;
  outputs: { resourceId: string; ratePerSec: number }[];
  inputs?: { resourceId: string; ratePerSec: number }[];
  boost?: { multiplier: number; durationLoopSec: number; label: string };
}

export interface ResourceDef {
  id: string;
  displayName: string;
  icon: string;
  startAmount?: number;
  showFromStart?: boolean;
}

export interface SchoolTier {
  tier: number;
  title: string;
  unlockText: string;
  knowledgeFlag?: string;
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
  unlockCondition?: Condition[];
  unlockHint?: string;
  studyActionLabel: string;
  studyXpPerLoopSec: number;
  estimatedLoopsToMaxTier: number;
  tiers: SchoolTier[];
}

// Legacy upgrade definitions stay loadable for old saves/content, but automatic
// practice is now the player-facing progression model.
export type UpgradeEffect =
  | { kind: "timeMult"; appliesTo: string; perLevel: number }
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
  group: string;
}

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

export interface MasteryCurveConfig {
  maxSpeed: number;
  softCapReps: number;
}

export interface MasteryGroupConfig {
  displayName: string;
  maxSpeed?: number;
  softCapReps?: number;
  /** Default broad-group repetitions awarded when a task completes. */
  repGain?: number;
}

export interface MasteryConfig {
  task: MasteryCurveConfig;
  group: MasteryCurveConfig;
  /** Hard cap after exact-task and broad-group speed are combined. */
  totalMaxSpeed: number;
  defaultTaskRepGain: number;
  defaultGroupRepGain: number;
  groups: Record<string, MasteryGroupConfig>;
}

export interface BalanceConfig {
  timeScale: number;
  doomClockTotalSec: number;
  offlineCapRealSec: number;
  autosaveIntervalRealSec: number;
  xpSourceMultipliers: Record<XpSourceType, number>;
  aptitude: { xpBase: number; xpGrowth: number; timeCompressionPerLevel: number };
  /** Legacy values kept for save/content compatibility. */
  muscleMemory: {
    repPointBase: number;
    lifetimeSoftCap: number;
  };
  mastery: MasteryConfig;
  search: {
    timeGrowth: number;
    defaultMaxSearchesPerLoop: number;
  };
  loopHistoryCap: number;
}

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

/**
 * Runtime-resolved content. This is intentionally plain JSON-compatible data so
 * the Admin Content Studio can export/import it directly.
 */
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

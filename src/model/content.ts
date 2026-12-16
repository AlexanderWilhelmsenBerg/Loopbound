import type { FlagValue, LoopEndCause, SchoolId } from "./types";

export const SKILL_RANKS = ["Beginner", "Intermediate", "Expert", "Master", "Grandmaster"] as const;
export type SkillRank = (typeof SKILL_RANKS)[number];

// ---------------------------------------------------------------------------
// Content-pack schema (spec §9).
// ---------------------------------------------------------------------------

export type Condition =
  | { type: "flag"; flag: string; equals: FlagValue }
  | { type: "loopFlag"; flag: string; equals: FlagValue }
  | { type: "aptitudeAtLeast"; school: SchoolId; level: number }
  | { type: "aptitudeBelow"; school: SchoolId; level: number }
  | { type: "journalTopic"; topicId: string; fromEarlierLoop?: boolean }
  | { type: "loopNumberAtLeast"; loop: number }
  | { type: "resourceAtLeast"; resourceId: string; amount: number }
  | { type: "skillAtLeast"; skillId: string; competence: number }
  | { type: "skillKnown"; skillId: string }
  | { type: "skillRankAtLeast" | "skillRankBelow"; skillId: string; rank: SkillRank }
  | { type: "skillCeilingBelow" | "skillCeilingAtLeast"; skillId: string; value: number }
  | { type: "skillAtCurrentCeiling"; skillId: string }
  | { type: "healthBelow"; value: number }
  | { type: "needAbove"; need: SurvivalNeedId; value: number }
  | { type: "journalTopicCountAtLeast"; prefix: string; count: number }
  | { type: "loopState"; machineId: string; state: string }
  | { type: "loreKnown"; loreId: string }
  | { type: "region"; regionId: string };

export type Trigger =
  | { type: "stateRestored" }
  | { type: "loopStart" }
  | { type: "location"; regionId: string }
  | { type: "actionPerformed"; actionId: string }
  | { type: "actionStarted"; actionId: string }
  | { type: "actionCancelled"; actionId: string }
  | { type: "travelStarted"; fromRegionId: string }
  | { type: "flagSet"; flag: string }
  | { type: "inLoopTimeAtLeast"; sec: number }
  | { type: "inLoopBoundary"; sec: number }
  | { type: "scheduledBoundary"; boundaryId: string }
  | { type: "catastropheDeadlineReached"; profileId: string }
  | { type: "resourceThreshold"; resourceId: string; amount: number }
  | { type: "aptitudeAtLeast"; school: SchoolId; level: number }
  | { type: "explorationAtLeast"; regionId: string; percent: number };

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
  | { type: "raiseSkillCeilingAtLeast"; skillId: string; value: number }
  | { type: "teachMagicSense" }
  | { type: "magicInstability"; delta: number; deathHeadline?: string }
  | { type: "transitionLoopState"; machineId: string; to: string }
  | { type: "interruptActiveTask"; actionId?: string; methodIds?: string[]; logText?: string }
  | { type: "forceAction"; actionId: string; autoStart?: boolean; unavailableEndLoop?: { cause: LoopEndCause; headline: string } }
  | { type: "beginLoopClock" }
  | { type: "scheduleBoundary"; boundaryId: string; delaySec: number }
  | { type: "grantMuscleMemory"; points: number }
  | { type: "grantRecipe"; recipeId: string }
  | { type: "gateAptitudeTier"; school: SchoolId; tier: number }
  | { type: "endLoop"; cause: LoopEndCause; headline: string }
  | { type: "log"; text: string }
  | { type: "notable"; text: string }
  | { type: "playMusicCue"; cueId: string }
  | { type: "achievement"; id: string };

export interface LoopStateTransitionDef {
  from: string;
  to: string;
}

export interface LoopStateMachineDef {
  id: string;
  initialState: string;
  states: string[];
  transitions: LoopStateTransitionDef[];
  /** Optional physical-clock mapping. A state transition replaces the active absolute profile atomically. */
  catastropheProfileByState?: Record<string, string>;
}

export interface CatastropheProfileDef {
  id: string;
  /** Absolute in-loop deadline measured from loop start. */
  absoluteDeadlineSec: number;
  /** Story-authored loop-end line. The engine never hard-codes profile prose. */
  expiryHeadline: string;
}

export type DeadlineKnowledgeTarget =
  | { type: "boundaryEvent"; eventId: string }
  | { type: "catastropheProfile"; profileId: string };

export interface DeadlineKnowledgeStageDef {
  id: string;
  rank: number;
  precision: "approximate" | "exact";
  conditions: Condition[];
  /** Required for approximate stages. Exact text derives the target from engine truth. */
  text?: string;
}

export interface DeadlineKnowledgeDef {
  id: string;
  target: DeadlineKnowledgeTarget;
  /** Extra applicability beyond target activity, e.g. unresolved terminal coupling. */
  appliesWhen?: Condition[];
  /** Preserve learned approximate wording while the inactivation is not yet observable. */
  unobservedWhen?: Condition[];
  stages: DeadlineKnowledgeStageDef[];
  /** Retain learned timing as historical Knowledge when its target is inactive. */
  historicalWhenInactive?: boolean;
  /** Optional authored prefix such as "complete before"; the target time itself is engine-derived. */
  exactPrefix?: string;
}

export interface StoryEvent {
  id: string;
  /** Optional human-readable name used by the activity log/admin UI. */
  displayName?: string;
  /** Technical events can update hidden state without a generic player log entry. */
  hideActivity?: boolean;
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

export const ACTION_CATEGORIES = [
  "Explore",
  "Search",
  "Gather",
  "Hunt",
  "Combat",
  "Craft",
  "Study",
  "Train",
  "Social",
  "Stealth",
  "Travel",
  "Rest",
  "Consume",
  "Treat",
  "Utility",
] as const;

export type ActionCategory = (typeof ACTION_CATEGORIES)[number];

export const ACTION_EXERTIONS = ["None", "Light", "Moderate", "Heavy", "Extreme"] as const;

export type ActionExertion = (typeof ACTION_EXERTIONS)[number];

export const SURVIVAL_NEEDS = ["hydration", "satiety"] as const;
export type SurvivalNeedId = (typeof SURVIVAL_NEEDS)[number];

export const SURVIVAL_USE_POLICIES = ["routine", "protected"] as const;
export type SurvivalUsePolicy = (typeof SURVIVAL_USE_POLICIES)[number];

export interface SurvivalResourceDef {
  /** Which loop-local need this resource restores. */
  need: SurvivalNeedId;
  /** Positive authored restoration, clamped to the normalized need maximum. */
  restoreAmount: number;
  /** Routine supplies reconcile automatically; protected supplies are manual-only. */
  usePolicy: SurvivalUsePolicy;
  /** Required for routine supplies; lower values are consumed first. */
  routinePriority?: number;
}

export const ACTION_PERSISTENCE_SEMANTICS = [
  "loopLocalPhysicalOutcome",
  "persistentProgress",
  "persistentCompletion",
  "persistentMastery",
] as const;

export type ActionPersistenceSemantic = (typeof ACTION_PERSISTENCE_SEMANTICS)[number];

/** Passive metadata describing what an activity represents. It never mutates state by itself. */
export interface ActionSemanticsDef {
  category?: ActionCategory;
  exertion?: ActionExertion;
  persistence?: ActionPersistenceSemantic[];
}

export interface ResolvedActionSemantics {
  category: ActionCategory;
  exertion: ActionExertion;
  persistence: ActionPersistenceSemantic[];
}

export const LEGACY_ACTION_SEMANTICS: Readonly<ResolvedActionSemantics> = {
  category: "Utility",
  exertion: "None",
  persistence: [],
};

/** Resolve authored semantics without deriving meaning from ids, names, stats or existing actionKind. */
export function resolveActionSemantics(
  semantics: ActionSemanticsDef,
  methodOverride?: Pick<ActionMethod, "category" | "exertion">
): ResolvedActionSemantics {
  return {
    category: methodOverride?.category ?? semantics.category ?? LEGACY_ACTION_SEMANTICS.category,
    exertion: methodOverride?.exertion ?? semantics.exertion ?? LEGACY_ACTION_SEMANTICS.exertion,
    persistence: [...(semantics.persistence ?? LEGACY_ACTION_SEMANTICS.persistence)],
  };
}

export type Grant =
  | { type: "magicInstability"; delta: number }
  | { type: "muscleMemoryReps"; repId: string; amount: number }
  | { type: "aptitudeXp"; school: SchoolId; amount: number; sourceType: XpSourceType }
  | { type: "resource"; resourceId: string; amount: number }
  | { type: "restoreHealth"; amount: number }
  | { type: "setLoopFlag"; flag: string; value: FlagValue }
  | { type: "setFlag"; flag: string; value: FlagValue };

export interface ContinuousPracticeDef {
  repId: string;
  repsPerLoopSec: number;
}

export interface MethodDangerDef {
  /** Retained, specific observation can disclose danger on subsequent loops. */
  knownIf?: Condition[];
  knownWarning?: string;
  healthDamagePerHour: number;
  disclosure: "known" | "onFirstLoss";
  deathHeadline?: string;
  /** Remember this observation only when a lived hazard interval is fatal. */
  deathJournalTopicId?: string;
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

export interface SkillPracticeRelationship {
  /** Positive multiplier applied to qualifying lived execution time. */
  quality: number;
  /** Explicit authored challenge model; never inferred from action metadata. */
  challengeProfileId: string;
}

export interface MethodSkillRelationship {
  skillId: string;
  /** Whether this Skill contributes to this Method's execution time. */
  performance: "time" | "none";
  /** @deprecated Accepted for older editable packs. The rank band now determines speed. */
  doubleSpeedEvery?: number;
  /** Additional lived seconds per competence before an observed subject detects the follower. */
  pursuitSecPerCompetence?: number;
  /** When present, lived execution can also teach the referenced Skill. */
  practice?: SkillPracticeRelationship;
}

export interface ActionMethod {
  /** Optional semantic overrides; persistence always inherits from the parent action. */
  category?: ActionCategory;
  exertion?: ActionExertion;
  id: string;
  label: string;
  /** Optional authored discovery truth. Omit for legacy Methods that are player-known
   *  whenever their parent action is visible. This is evaluated, never persisted. */
  discoveredIf?: Condition[];
  /** Player-facing completion feasibility may compare against this deadline only when its projection is exact. */
  completionDeadlineKnowledgeId?: string;
  /** Execution requirements are evaluated only after discovery. */
  requirements?: (Condition & { unmetHint?: string })[];
  /** Player-safe wording for a legitimately discovered but unavailable Method.
   *  It is presentation copy, not an authorization to reveal an undiscovered Method. */
  lockedHint?: string;
  primaryStat: string;
  animationCategory: string;
  baseTimeCostSec: number;
  costs?: { resourceId: string; amount: number }[];
  grants?: Grant[];
  /** Long actions can teach continuously even when the player dies before finishing. */
  practice?: ContinuousPracticeDef;
  /** Physical danger is explicit authoring; never inferred from labels/categories/ids. */
  danger?: MethodDangerDef;
  /** Optional override of the action's mastery family/rates. */
  mastery?: MethodMasteryDef;
  /** Explicit broad Skill relationship. Absence means no Skill relevance. */
  skillRelationship?: MethodSkillRelationship;
  /** Once committed, the action cannot be safely cancelled. */
  committed?: boolean;
  onceSolvedFlag?: string;
  onceSolvedTimeCostSec?: number;
}

export interface ActionDef extends ActionSemanticsDef {
  id: string;
  displayName: string;
  description?: string;
  regionId: string;
  hidden?: boolean;
  visibleIf?: Condition[];
  repeatable?: boolean;
  depositId?: string;
  actionKind?: "search" | "gather" | "explore";
  /** Broad skill family. The exact task still learns independently. */
  masteryGroup?: string;
  /** Stable exact-task id. Defaults to this action id. */
  taskMasteryId?: string;
  /** Optional completion gains; balance defaults are used when omitted. */
  taskRepGain?: number;
  groupRepGain?: number;
  /** Reusable, independently earned persistent project. Each completed attempt
   *  contributes work, and lived partial attempts survive interruption/death.
   *  Its effects fire only after the final action actually completes. */
  persistentWork?: PersistentWorkDef;
  methods: ActionMethod[];
}

/** Stable progress key: work_<id> for research, explore_<region> for surveys.
 *  Never infer a new project's progress from a region's old survey percentage. */
export interface PersistentWorkDef {
  key: string;
  goal: number;
  unitsPerAction: number;
  completionEffects?: Effect[];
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

/** A point of interest revealed once exploration crosses `percent`. */
export interface ExplorationMilestone {
  /** Survey percentage at which this is revealed. Strictly ascending per region. */
  percent: number;
  id: string;
  title: string;
  /** One line of what the player now knows is there. */
  hint: string;
  /** Names a capability the player does not have yet. Set this instead of
   *  pointing at an action that cannot exist: the POI chip then reads as
   *  locked, and says what is missing rather than teasing a button. */
  requires?: string;
  /** The flag that ends that wait. Without it a `requires` chip reads locked
   *  forever — including after the capability ships, which turns a truthful
   *  "you cannot do this yet" into a lie on the day the feature starts
   *  working. Omit only for a capability no flag will ever grant. */
  requiresClearedBy?: string;
  effects: Effect[];
  /** Explicit migration-only opt-in for milestones already guaranteed by a
   *  previously completed survey. New discoveries must be earned independently. */
  backfillFromSurvey?: boolean;
}

export interface RegionExplorationDef {
  /** Cost of the first sweep of this loop at zero progress, before growth,
   *  the cross-loop penalty, mastery and aptitude compression. */
  sweepBaseTimeSec: number;
  /** Label for the generated Explore action; defaults to "Explore <region>". */
  label?: string;
  /** Blurb for the generated Explore action. No default: the region's own
   *  description says what the place is, not what walking it buys, so an
   *  omitted one ships as an Explore button with nothing under it. */
  description?: string;
  /** Gate on the generated Explore action — the Hollow is not explorable
   *  while the prologue is still chasing you through it. */
  visibleIf?: Condition[];
  /** How the character feels about how much of this place they know. The
   *  highest `atPercent` at or below current progress wins. */
  tierHints?: { atPercent: number; text: string }[];
  milestones: ExplorationMilestone[];
}

export interface TravelEdge extends ActionSemanticsDef {
  toRegionId: string;
  baseTimeCostSec: number;
  /** Optional generic Knowledge/capability-conditioned replacement for the authored base.
   *  This is resolved before normal Travel Mastery and never persists state itself. */
  baseTimeOverride?: {
    conditions: Condition[];
    baseTimeCostSec: number;
    activeLabel: string;
  };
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
  /** Explicit entry encounter for read-only route warnings; safeIf matches its authored bypass. */
  arrivalEncounter?: { actionId: string; safeIf?: Condition[] };
  unlockCondition?: Condition[];
  unlockHint?: string;
  /** Present iff this region has an exploration track. Its absence is
   *  load-bearing: deposits in regions without one keep search-based
   *  discovery (see `depositDiscoveredBySearch`). */
  exploration?: RegionExplorationDef;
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
  /** Optional generic Survival behavior. Absence means this is not a need-restoring supply. */
  survival?: SurvivalResourceDef;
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
  /** Legitimately learned name/catalogue, independently of practical study access. */
  nameKnownIf?: Condition[];
  unlockCondition?: Condition[];
  unlockHint?: string;
  studyActionLabel: string;
  /** Semantics for the continuous system-study task; it is not an ActionDef. */
  studySemantics?: ActionSemanticsDef;
  studyXpPerLoopSec: number;
  estimatedLoopsToMaxTier: number;
  tiers: SchoolTier[];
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
  evidenceKind?: "theory" | "observed" | "contradiction";
  title: string;
  entryText: string;
}

export interface MasteryCurveConfig {
  maxSpeed: number;
  softCapReps: number;
}

export interface ExactMasteryCurveConfig extends MasteryCurveConfig {
  /** Literal finite endpoint for exact task/local-route familiarity. */
  hardCapReps: number;
}

export interface MasteryGroupConfig {
  displayName: string;
  maxSpeed?: number;
  softCapReps?: number;
  /** Default broad-group repetitions awarded when a task completes. */
  repGain?: number;
}

export interface MasteryConfig {
  task: ExactMasteryCurveConfig;
  group: MasteryCurveConfig;
  /** Hard cap after exact-task and broad-group speed are combined. */
  totalMaxSpeed: number;
  defaultTaskRepGain: number;
  defaultGroupRepGain: number;
  groups: Record<string, MasteryGroupConfig>;
}

export interface AdaptiveSkillChallengeProfile {
  kind: "adaptive";
}

export interface FixedCapabilitySkillChallengeProfile {
  kind: "fixedCapability";
  masteryGroupId: string;
  fullRelevanceAtOrBelow: number;
  zeroRelevanceAtOrAbove: number;
  exactMasteryWeight: number;
  broadMasteryWeight: number;
}

export type SkillChallengeProfile =
  | AdaptiveSkillChallengeProfile
  | FixedCapabilitySkillChallengeProfile;

export interface PerSkillLearningConfig {
  /** Competence required to finish the first rank band. Defaults to 50. */
  intermediateThreshold?: number;
  /** Baseline ceiling reachable without instruction. */
  selfTaughtCeiling: number;
  /** Competence gained per effective in-loop hour before relevance/quality/diminishing returns. */
  baseRatePerEffectiveHour: number;
  /** Distance from the current ceiling that snaps to the literal plateau. */
  plateauSnap: number;
}

export interface SkillLearningConfig {
  competenceMax: number;
  /** Maximum ceiling current instruction can grant. Previously earned ceilings remain valid. */
  instructionCap?: number;
  /** Learning tuning is owned per Skill so future Skills can progress at different rates. */
  skills: Record<string, PerSkillLearningConfig>;
  performancePerCompetence: number;
  performanceMaxSpeed: number;
  combinedProgressionMaxSpeed: number;
  challengeProfiles: Record<string, SkillChallengeProfile>;
}

export interface SurvivalNeedBalanceConfig {
  baseDrainPerHour: number;
  autoUseThreshold: number;
  zeroHealthDamagePerHour: number;
}

export interface SurvivalBalanceConfig {
  /** Slice 9 uses one normalized 0..100 scale for both needs. */
  needMax: number;
  hydration: SurvivalNeedBalanceConfig;
  satiety: SurvivalNeedBalanceConfig;
  exertionMultipliers: Record<
    ActionExertion,
    { hydration: number; satiety: number }
  >;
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
  skillLearning: SkillLearningConfig;
  survival: SurvivalBalanceConfig;
  search: {
    timeGrowth: number;
    defaultMaxSearchesPerLoop: number;
  };
  exploration: {
    sweepYieldPercent: number;
    timeGrowth: number;
    /** Later sweeps of a well-known place cost more: already-walked ground has
     *  to be crossed again to reach what is left. */
    crossLoopTimePenaltyDivisor: number;
    masteryGroupId: string;
  };
  loopHistoryCap: number;
}

export interface SkillDef {
  /** Stable content identifier. */
  id: string;
  /** Player-facing display name. */
  name: string;
  /** Broad transferable mundane competence domain. */
  description: string;
  /** Coached work required for competence beyond self-practice up to Intermediate. */
  intermediateCourseActionId?: string;
  intermediateTechnique?: {
    name: string;
    description: string;
    flag: string;
    lessonActionId: string;
    speed?: { multiplier: number; methodIds: string[] };
  };
}

export interface ContentPack {
  packId: string;
  version: number;
  minEngineVersion?: number;
  npcs?: NpcDef[];
  resources?: ResourceDef[];
  skills?: SkillDef[];
  regions?: RegionDef[];
  actions?: ActionDef[];
  generators?: GeneratorDef[];
  schools?: SchoolDef[];
  storyEvents?: StoryEvent[];
  dialogues?: Dialogue[];
  loreFragments?: LoreFragment[];
  journalTopics?: JournalTopicDef[];
  deposits?: DepositDef[];
  flagsDefined?: string[];
  loopStateMachines?: LoopStateMachineDef[];
  catastropheProfiles?: CatastropheProfileDef[];
  deadlineKnowledge?: DeadlineKnowledgeDef[];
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
  skills: Record<string, SkillDef>;
  regions: Record<string, RegionDef>;
  actions: Record<string, ActionDef>;
  generators: Record<string, GeneratorDef>;
  schools: Record<SchoolId, SchoolDef>;
  storyEvents: StoryEvent[];
  dialogues: Record<string, Dialogue>;
  loreFragments: Record<string, LoreFragment>;
  journalTopics: Record<string, JournalTopicDef>;
  deposits: Record<string, DepositDef>;
  loopStateMachines: Record<string, LoopStateMachineDef>;
  catastropheProfiles: Record<string, CatastropheProfileDef>;
  deadlineKnowledge: Record<string, DeadlineKnowledgeDef>;
  /** Declared persistent flags retained from content packs for editable-content reference validation. */
  flagsDefined: string[];
}

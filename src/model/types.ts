import Decimal from "break_infinity.js";

// ---------------------------------------------------------------------------
// Core game-state model (spec §5).
// ---------------------------------------------------------------------------

export type SchoolId =
  | "evocation"
  | "glyphs"
  | "magitek"
  | "manaControl"
  | "life"
  | "manaFusion"
  | "transmutation";

export const ALL_SCHOOLS: SchoolId[] = [
  "evocation",
  "glyphs",
  "magitek",
  "manaControl",
  "life",
  "manaFusion",
  "transmutation",
];

export type LoopEndCause =
  | "death"
  | "voluntary_reset"
  | "objective_complete"
  | "doom_clock_expired";

export type FlagValue = boolean | number | string;

export interface AptitudeState {
  level: number;
  xp: Decimal;
  studyTimeInvestedSec: number;
}

export interface LoopRecord {
  loopNumber: number;
  cause: LoopEndCause;
  inLoopDurationSec: number;
  muscleMemoryGained: string;
  notable: string[];
  endedAtReal: number;
  /** Active catastrophe profile at loop end; optional on legacy history. */
  catastropheProfileId?: string;
  /** What was learned or witnessed before the reset. Absent on older records. */
  journalChanges?: LoopJournalChanges;
}

export interface LoopJournalChanges {
  topicIds: string[];
  loreIds: string[];
  outcomeIds: string[];
}

export interface JournalState {
  topics: string[];
  discoveredVia: Record<string, string>;
  discoveredIn: Record<string, string>;
  lastSpokeWith: Record<string, { regionId: string; loopNumber: number }>;
}

export interface PersistentProgress {
  muscleMemory: {
    points: Decimal;
    upgrades: Record<string, number>;
    lifetimeReps: Record<string, number>;
  };
  /** Permanent numeric ledger keyed by an opaque id. Deliberately generic:
   *  exploration writes `explore_<regionId>` as a 0–100 percentage, and later
   *  systems (investigations, skills) get to reuse the same shelf rather than
   *  each adding a field that every save has to learn about. */
  progress: Record<string, number>;
  aptitude: Record<SchoolId, AptitudeState>;
  lore: string[];
  journal: JournalState;
  knownRecipes: string[];
  loopHistory: LoopRecord[];
  achievements: string[];
  unlockedRegions: string[];
}

export interface ActiveTask {
  kind: "action" | "travel" | "study";
  id: string;
  methodId?: string;
  label: string;
  totalLoopSec: number;
  remainingLoopSec: number;
  animationCategory: string;
  /** Remaining waypoints of an explicitly chosen familiar journey, after
   * this leg. Persisted with the task so cancellation cannot leave a queue. */
  familiarTravel?: { originRegionId: string; remainingRegionIds: string[] };
  /** Identifies the running stage. Only a successful preparation can start
   * the finish; the finishing task keeps the id for its progress display. */
  compoundActionId?: string;
  /** Positive once this physical attempt has actually lost Health. */
  healthLostThisAttempt?: number;
  /** Work units this individual action attempt can legitimately earn. Stored
   *  with the task so a mid-attempt save can resume without multiplying work. */
  workGainUnits?: number;
}

/** An unfinished physical survey keeps its original rate within this loop. */
export interface SurveyAttempt {
  actionId: string;
  methodId: string;
  totalLoopSec: number;
  remainingLoopSec: number;
  workGainUnits: number;
}

export interface InterruptedAction {
  actionLabel: string;
  methodLabel?: string;
  reason: "health" | "boundary";
}

export interface DoomClock {
  /** Authoritative content profile that owns totalDurationSec. */
  profileId: string;
  totalDurationSec: number;
  elapsedSec: number;
}

export type LogEntryKind =
  | "story"
  | "dialogue"
  | "choice"
  | "event"
  | "lore"
  | "journal"
  | "action"
  | "travel"
  | "skill"
  | "system";

/** Rich, replayable activity log. `kind`/`title` are optional so old saves load. */
export interface LogEntry {
  atLoopSec: number;
  text: string;
  kind?: LogEntryKind;
  title?: string;
  speaker?: string;
}

export interface LoopState {
  loopNumber: number;
  inLoopClockSec: number;
  /** Loop-local physical state. A new body always starts at full Health. */
  health: number;
  /** Loop-local physical expedition needs. New bodies always start full. */
  hydration: number;
  satiety: number;
  /** Loop-local UX latches; never persistent knowledge/progression. */
  healthDisclosed: boolean;
  hydrationDisclosed: boolean;
  satietyDisclosed: boolean;
  doomClock: DoomClock;
  currentRegionId: string;
  resources: Record<string, Decimal>;
  generators: Record<string, { owned: number; boostUntilLoopSec: number }>;
  repsThisLoop: Record<string, number>;
  xpGainedThisLoop: Record<SchoolId, Decimal>;
  loreGainedThisLoop: string[];
  journalGainedThisLoop: string[];
  worldState: Record<string, FlagValue>;
  searchesThisLoop: Record<string, number>;
  /** Exploration sweeps performed per region this loop. Resets with the loop;
   *  the progress it buys does not. */
  sweepsThisLoop: Record<string, number>;
  surveyAttempts: Record<string, SurveyAttempt>;
  takenThisLoop: Record<string, number>;
  unlockedActions: string[];
  firedEvents: string[];
  /** Strict physical boundaries already resolved this loop, even when their conditions were false. */
  resolvedBoundaries: string[];
  activeTask: ActiveTask | null;
  /** Unpaid local actions, rechecked individually when their turn comes. */
  actionQueue: QueuedAction[];
  pendingDialogue: { id: string; lineIndex: number; queue: string[] } | null;
  notable: string[];
  log: LogEntry[];
  /** Fatal in-progress action evidence copied into the loop summary. */
  interruptedAction: InterruptedAction | null;
  ended: null | { cause: LoopEndCause; headline: string };
}

export const BLADE_STYLES = ["steel", "shortSword", "knife", "bastardSword", "longKatana", "darkBastardSword"] as const;
export type BladeStyle = (typeof BLADE_STYLES)[number];

export const MAX_QUEUED_ACTIONS = 99;
export interface QueuedAction {
  actionId: string;
  methodId: string;
  count: number;
}

export interface GameSettings {
  /** Cosmetic only. Possession still comes from this loop's has_sword flag. */
  bladeStyle: BladeStyle;
  musicVolume: number;
  sfxVolume: number;
  reduceMotion: boolean;
  reduceAudio: boolean;
  colorblindSafe: boolean;
  textScale: number;
}

export type PacingPreset = "standard" | "shortClock";

export interface GameState {
  version: number;
  meta: {
    createdAt: number;
    lastSeenAt: number;
    totalLoops: number;
    totalPlaytimeSec: number;
    protagonistGender: "boy" | "girl" | null;
    pacingPreset: PacingPreset;
  };
  persistent: PersistentProgress;
  pendingSummary: LoopSummary | null;
  flags: Record<string, FlagValue>;
  loop: LoopState;
  settings: GameSettings;
}

export interface LoopSummary {
  loopNumber: number;
  cause: LoopEndCause;
  headline: string;
  flavor: string;
  inLoopDurationSec: number;
  muscleMemory: {
    total: Decimal;
    perAction: { repId: string; label: string; reps: number; points: Decimal }[];
  };
  aptitude: { school: SchoolId; xp: Decimal; levelBefore: number; levelAfter: number }[];
  lore: string[];
  journal: string[];
  /** First-time Skill recognition feedback retained for the loop-end screen. Optional for old saves. */
  newLearning?: { title: string; text: string }[];
  /** Present when Health ended an action before completion. */
  interruptedAction?: InterruptedAction;
  nextLoopNumber: number;
  /** Physical catastrophe profile at the instant this loop ended. */
  catastropheProfileId?: string;
}

export function emptyAptitude(): Record<SchoolId, AptitudeState> {
  const out = {} as Record<SchoolId, AptitudeState>;
  for (const s of ALL_SCHOOLS) {
    out[s] = { level: 0, xp: new Decimal(0), studyTimeInvestedSec: 0 };
  }
  return out;
}

export function emptyPersistent(): PersistentProgress {
  return {
    muscleMemory: { points: new Decimal(0), upgrades: {}, lifetimeReps: {} },
    progress: {},
    aptitude: emptyAptitude(),
    lore: [],
    journal: { topics: [], discoveredVia: {}, discoveredIn: {}, lastSpokeWith: {} },
    knownRecipes: [],
    loopHistory: [],
    achievements: [],
    unlockedRegions: [],
  };
}

import Decimal from "break_infinity.js";

// ---------------------------------------------------------------------------
// Core game-state model (spec §5).
//
// The single most important rule of the codebase, encoded here as types:
//   - `PersistentProgress` survives every loop reset.
//   - `LoopState` is wiped and rebuilt from PersistentProgress + content on
//     every reset, by LoopManager.createLoopState(). Nothing may live only in
//     LoopState that the design says should carry over.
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
  level: number; // discrete tier, gates content
  xp: Decimal; // progress toward next tier
  studyTimeInvestedSec: number;
}

export interface LoopRecord {
  loopNumber: number;
  cause: LoopEndCause;
  inLoopDurationSec: number;
  muscleMemoryGained: string; // Decimal serialized
  notable: string[]; // headline events of the loop
  endedAtReal: number;
}

export interface JournalState {
  topics: string[]; // known topicIds (permanent, route-independent)
  discoveredVia: Record<string, string>; // topicId -> eventId that revealed it
  discoveredIn: Record<string, string>; // topicId -> regionId where learned
}

export interface PersistentProgress {
  muscleMemory: {
    points: Decimal; // spendable currency
    upgrades: Record<string, number>; // upgradeId -> level purchased
    lifetimeReps: Record<string, number>; // actionRepId -> total reps ever (drives diminishing returns)
  };
  aptitude: Record<SchoolId, AptitudeState>;
  lore: string[]; // loreFragmentIds
  journal: JournalState;
  knownRecipes: string[];
  loopHistory: LoopRecord[]; // capped ring buffer, newest last
  achievements: string[];
  unlockedRegions: string[]; // permanently unlocked route-graph nodes
}

export interface ActiveTask {
  kind: "action" | "travel" | "study";
  id: string; // actionId | destination regionId | schoolId
  methodId?: string; // chosen method for multi-method actions
  label: string;
  totalLoopSec: number; // -1 => open-ended (study sessions)
  remainingLoopSec: number;
  animationCategory: string;
}

export interface DoomClock {
  totalDurationSec: number; // content-defined, fixed within an act (spec §6.3)
  elapsedSec: number;
}

export interface LoopState {
  loopNumber: number;
  inLoopClockSec: number; // virtual in-loop time elapsed
  doomClock: DoomClock;
  currentRegionId: string;
  resources: Record<string, Decimal>; // wiped each loop
  generators: Record<string, { owned: number; boostUntilLoopSec: number }>;
  repsThisLoop: Record<string, number>; // actionRepId -> reps this loop
  xpGainedThisLoop: Record<SchoolId, Decimal>;
  loreGainedThisLoop: string[];
  journalGainedThisLoop: string[];
  worldState: Record<string, FlagValue>; // loop-scoped flags, e.g. "bandits_alerted"
  /** depositId -> searches completed this loop. Drives both the find-cap and
   *  the rising cost of each further search (§ search-before-gather). */
  searchesThisLoop: Record<string, number>;
  /** depositId -> units already taken this loop, drawn against that cap. */
  takenThisLoop: Record<string, number>;
  unlockedActions: string[]; // actions revealed by events this loop
  firedEvents: string[]; // non-repeatable events already fired this loop
  activeTask: ActiveTask | null;
  /** Serialized mirror of the open dialogue, so choice-gated effects survive
   *  the OS killing a backgrounded webview mid-conversation. */
  pendingDialogue: { id: string; lineIndex: number; queue: string[] } | null;
  notable: string[];
  log: { atLoopSec: number; text: string }[];
  ended: null | { cause: LoopEndCause; headline: string };
}

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  reduceMotion: boolean;
  reduceAudio: boolean;
  colorblindSafe: boolean; // swaps status greens/reds for a blue/orange pair
  textScale: number; // 1 = default
}

export interface GameState {
  version: number; // save-migration version
  meta: {
    createdAt: number;
    lastSeenAt: number;
    totalLoops: number;
    totalPlaytimeSec: number;
    protagonistGender: "boy" | "girl" | null; // null until character select
  };
  persistent: PersistentProgress;
  /** The Loop Summary the player has not acknowledged yet. Persisted so that
   *  closing the app on the summary screen doesn't consume it — for a first
   *  death that screen carries the game's only tutorial. */
  pendingSummary: LoopSummary | null;
  flags: Record<string, FlagValue>; // persistent story/world/puzzle flags — NEVER wiped by reset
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
  nextLoopNumber: number;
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
    aptitude: emptyAptitude(),
    lore: [],
    journal: { topics: [], discoveredVia: {}, discoveredIn: {} },
    knownRecipes: [],
    loopHistory: [],
    achievements: [],
    unlockedRegions: [],
  };
}

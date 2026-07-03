import { Decimal, D } from "./num";
import type { GameState, SchoolId } from "../model/types";
import { ALL_SCHOOLS, emptyPersistent } from "../model/types";

export const SAVE_VERSION = 1;

// Decimal values are serialized via toString()/fromString(), never raw
// JSON.stringify (spec §12.1).

export function serializeGameState(state: GameState): string {
  // NOTE: Decimal defines toJSON(), which JSON.stringify applies BEFORE the
  // replacer sees the value — so we must read the raw value off the parent
  // object (`this[key]`) to tag Decimals for revival.
  return JSON.stringify(state, function (key, value) {
    const raw = (this as Record<string, unknown>)[key];
    if (raw instanceof Decimal) return { __dec: raw.toString() };
    return value;
  });
}

export function deserializeGameState(json: string): GameState {
  const raw = JSON.parse(json, (_key, value) => {
    if (value && typeof value === "object" && typeof value.__dec === "string") {
      return D(value.__dec);
    }
    return value;
  }) as GameState;
  return migrate(raw);
}

// ---------------------------------------------------------------------------
// Migration registry (spec §12.1): old saves upgrade forward, never break.
// Add `migrations[N] = (s) => {...}` to migrate from version N to N+1.
// ---------------------------------------------------------------------------
const migrations: Record<number, (s: GameState) => void> = {};

function migrate(state: GameState): GameState {
  let v = state.version ?? 1;
  while (v < SAVE_VERSION) {
    const step = migrations[v];
    if (!step) break;
    step(state);
    v += 1;
    state.version = v;
  }
  repair(state);
  return state;
}

/** Defensive fill-in so a save from a slightly different content set never
 *  crashes the engine ("fail soft" rule, spec §4). */
function repair(state: GameState): void {
  const blank = emptyPersistent();
  state.persistent = { ...blank, ...state.persistent };
  state.persistent.muscleMemory = { ...blank.muscleMemory, ...state.persistent.muscleMemory };
  state.persistent.journal = { ...blank.journal, ...state.persistent.journal };
  for (const s of ALL_SCHOOLS) {
    if (!state.persistent.aptitude[s as SchoolId]) {
      state.persistent.aptitude[s as SchoolId] = { level: 0, xp: D(0), studyTimeInvestedSec: 0 };
    }
    // Mid-loop saves from before a school existed need the loop-side ledger
    // too, or the first XP grant for that school throws in the tick loop.
    if (state.loop && !state.loop.xpGainedThisLoop[s as SchoolId]) {
      state.loop.xpGainedThisLoop[s as SchoolId] = D(0);
    }
  }
  if (state.loop && state.loop.pendingDialogue === undefined) {
    state.loop.pendingDialogue = null;
  }
  state.flags = state.flags ?? {};
  const defaults = {
    musicVolume: 0.7,
    sfxVolume: 0.8,
    reduceMotion: false,
    reduceAudio: false,
    colorblindSafe: false,
    textScale: 1,
  };
  state.settings = { ...defaults, ...(state.settings ?? {}) };
}

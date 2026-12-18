import { Decimal, D } from "./num";
import type { GameState, SchoolId, QueuedAction } from "../model/types";
import { ALL_SCHOOLS, BLADE_STYLES, MAX_QUEUED_ACTIONS, emptyPersistent } from "../model/types";
import { repairSkillCompetenceProgress } from "./skills";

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
  let v = Number.isFinite(state.version) ? state.version : 1;
  // A save from a NEWER build can't be migrated backwards; clamp so it is at
  // least repaired and loaded against the current shape rather than trusted as-is.
  if (v > SAVE_VERSION) v = SAVE_VERSION;
  while (v < SAVE_VERSION) {
    const step = migrations[v];
    if (!step) break;
    step(state);
    v += 1;
  }
  state.version = v;
  repair(state);
  return state;
}

function repairActionQueue(value: unknown): QueuedAction[] {
  if (!Array.isArray(value) || value.length > MAX_QUEUED_ACTIONS) return [];
  let total = 0;
  const queue: QueuedAction[] = [];
  for (const entry of value) {
    if (!entry || typeof entry.actionId !== "string" || !entry.actionId ||
      typeof entry.methodId !== "string" || !entry.methodId ||
      !Number.isSafeInteger(entry.count) || entry.count < 1) return [];
    total += entry.count;
    if (total > MAX_QUEUED_ACTIONS) return [];
    queue.push({ actionId: entry.actionId, methodId: entry.methodId, count: entry.count });
  }
  return queue;
}

/** Defensive fill-in so a save from a slightly different content set never
 *  crashes the engine ("fail soft" rule, spec §4). */
function repair(state: GameState): void {
  // meta feeds the offline-progress arithmetic. A missing/garbled lastSeenAt
  // produced NaN there, which slipped past the `< 10` guard and poisoned the
  // doom clock — after which the loop could never end.
  const now = Date.now();
  state.meta = { ...state.meta } as GameState["meta"];
  if (!Number.isFinite(state.meta.lastSeenAt)) state.meta.lastSeenAt = now;
  if (!Number.isFinite(state.meta.createdAt)) state.meta.createdAt = now;
  if (!Number.isFinite(state.meta.totalLoops)) state.meta.totalLoops = 0;
  if (!Number.isFinite(state.meta.totalPlaytimeSec)) state.meta.totalPlaytimeSec = 0;
  if (state.meta.pacingPreset !== "shortClock") state.meta.pacingPreset = "standard";
  if (state.meta.protagonistGender === undefined) state.meta.protagonistGender = null;

  const blank = emptyPersistent();
  state.persistent = { ...blank, ...state.persistent };
  state.persistent.muscleMemory = { ...blank.muscleMemory, ...state.persistent.muscleMemory };
  state.persistent.journal = { ...blank.journal, ...state.persistent.journal };
  const meetings = state.persistent.journal.lastSpokeWith;
  state.persistent.journal.lastSpokeWith = Object.fromEntries(
    Object.entries(meetings && typeof meetings === "object" && !Array.isArray(meetings) ? meetings : {})
      .filter(([id, meeting]) => id && meeting && typeof meeting.regionId === "string" &&
        meeting.regionId.length > 0 && Number.isInteger(meeting.loopNumber) && meeting.loopNumber > 0)
  );
  state.persistent.loopHistory = Array.isArray(state.persistent.loopHistory)
    ? state.persistent.loopHistory.filter((record) => record && Number.isFinite(record.loopNumber))
    : [];
  for (const record of state.persistent.loopHistory) {
    const changes = record.journalChanges;
    if (!changes) continue;
    for (const key of ["topicIds", "loreIds", "outcomeIds"] as const) {
      if (!Array.isArray(changes[key]) || changes[key].some((id) => typeof id !== "string")) {
        delete record.journalChanges;
        break;
      }
    }
  }
  // Spreading `blank` only fills a *missing* key, so an imported `progress: null`
  // survives it and the first exploration sweep throws while writing into it.
  state.persistent.progress = { ...blank.progress, ...state.persistent.progress };
  // Research and survey progress is untrusted serialized data. In particular,
  // NaN/Infinity/negative values must not mint completion or lock a project.
  for (const [key, value] of Object.entries(state.persistent.progress)) {
    if (!key.startsWith("work_") && !key.startsWith("explore_") && !key.startsWith("milestone_")) continue;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      state.persistent.progress[key] = 0;
    } else if (key.startsWith("explore_")) {
      state.persistent.progress[key] = Math.min(100, value);
    } else if (key.startsWith("milestone_")) {
      state.persistent.progress[key] = Math.min(1, value);
    }
  }
  repairSkillCompetenceProgress(state.persistent.progress);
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
  if (state.loop && !state.loop.searchesThisLoop) state.loop.searchesThisLoop = {};
  // A mid-loop save written before exploration existed reaches the tick loop
  // with no sweep ledger; the first completed sweep would then throw there.
  if (state.loop && !state.loop.sweepsThisLoop) state.loop.sweepsThisLoop = {};
  if (state.loop) {
    const attempts = state.loop.surveyAttempts;
    if (!attempts || typeof attempts !== "object" || Array.isArray(attempts)) {
      state.loop.surveyAttempts = {};
    } else {
      for (const [regionId, attempt] of Object.entries(attempts)) {
        if (!attempt || typeof attempt !== "object" ||
          typeof attempt.actionId !== "string" || typeof attempt.methodId !== "string" ||
          !Number.isFinite(attempt.totalLoopSec) || attempt.totalLoopSec <= 0 ||
          !Number.isFinite(attempt.remainingLoopSec) || attempt.remainingLoopSec < 0 ||
          attempt.remainingLoopSec > attempt.totalLoopSec ||
          !Number.isFinite(attempt.workGainUnits) || attempt.workGainUnits <= 0) {
          delete attempts[regionId];
        }
      }
    }
  }
  if (state.loop && !state.loop.takenThisLoop) state.loop.takenThisLoop = {};
  if (state.loop && !state.loop.worldState) state.loop.worldState = {};
  if (state.loop && !Array.isArray(state.loop.resolvedBoundaries)) state.loop.resolvedBoundaries = [];
  if (state.loop && !Number.isFinite(state.loop.inLoopClockSec)) state.loop.inLoopClockSec = 0;
  if (state.loop) {
    const loopRecord = state.loop as unknown as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(loopRecord, "health")) {
      state.loop.health = 100;
    } else if (typeof loopRecord.health === "number" && Number.isFinite(loopRecord.health)) {
      state.loop.health = Math.min(100, Math.max(0, loopRecord.health));
    } else {
      // Present-but-malformed Health is corruption, not an old save: fail toward
      // canonical death rather than granting a free full-body resurrection.
      state.loop.health = 0;
    }
    for (const need of ["hydration", "satiety"] as const) {
      if (!Object.prototype.hasOwnProperty.call(loopRecord, need)) {
        state.loop[need] = 100;
      } else if (typeof loopRecord[need] === "number" && Number.isFinite(loopRecord[need])) {
        state.loop[need] = Math.min(100, Math.max(0, loopRecord[need]));
      } else {
        // A present malformed need is corruption, not a legacy omission. Failing
        // to zero avoids turning edited/corrupt saves into a free refill.
        state.loop[need] = 0;
      }
    }
    if (typeof loopRecord.healthDisclosed !== "boolean") state.loop.healthDisclosed = false;
    if (typeof loopRecord.hydrationDisclosed !== "boolean") state.loop.hydrationDisclosed = false;
    if (typeof loopRecord.satietyDisclosed !== "boolean") state.loop.satietyDisclosed = false;

    // Imported resource quantities are untrusted. Preserve finite non-negative
    // fractions exactly; never round a partial unit up into a consumable supply.
    if (!state.loop.resources || typeof state.loop.resources !== "object") {
      state.loop.resources = {};
    } else {
      for (const [resourceId, rawQuantity] of Object.entries(
        state.loop.resources as unknown as Record<string, unknown>
      )) {
        try {
          const quantity =
            rawQuantity instanceof Decimal
              ? rawQuantity
              : typeof rawQuantity === "number" || typeof rawQuantity === "string"
                ? D(rawQuantity)
                : D(0);
          const numeric = quantity.toNumber();
          state.loop.resources[resourceId] =
            Number.isFinite(numeric) && numeric >= 0 ? quantity : D(0);
        } catch {
          state.loop.resources[resourceId] = D(0);
        }
      }
    }

    state.loop.actionQueue = repairActionQueue(state.loop.actionQueue);
    const travelTask = state.loop.activeTask;
    if (travelTask?.familiarTravel !== undefined) {
      const route = travelTask.familiarTravel;
      if (travelTask.kind !== "travel" || !route ||
        typeof route.originRegionId !== "string" || !Array.isArray(route.remainingRegionIds) ||
        route.remainingRegionIds.length < 1 || route.remainingRegionIds.length > 64 ||
        route.remainingRegionIds.some(id => typeof id !== "string" || !id)) {
        delete travelTask.familiarTravel;
      }
    }
    if (state.loop.interruptedAction === undefined) state.loop.interruptedAction = null;
    if (state.loop.activeTask?.workGainUnits !== undefined &&
      (!Number.isFinite(state.loop.activeTask.workGainUnits) || state.loop.activeTask.workGainUnits <= 0)) {
      delete state.loop.activeTask.workGainUnits;
    }
    if (state.loop.activeTask && typeof state.loop.activeTask.compoundActionId !== "string") {
      delete state.loop.activeTask.compoundActionId;
    }
    // Do not let a corrupt in-flight work timer award instant completion.
    if (state.loop.activeTask?.kind === "action" &&
      (!Number.isFinite(state.loop.activeTask.totalLoopSec) || state.loop.activeTask.totalLoopSec <= 0 ||
        !Number.isFinite(state.loop.activeTask.remainingLoopSec) ||
        state.loop.activeTask.remainingLoopSec < 0)) {
      state.loop.activeTask = null;
    }
    if (
      state.loop.activeTask &&
      (!Number.isFinite(state.loop.activeTask.healthLostThisAttempt) ||
        (state.loop.activeTask.healthLostThisAttempt ?? 0) <= 0)
    ) {
      delete state.loop.activeTask.healthLostThisAttempt;
    }
  }
  state.flags = state.flags ?? {};
  if (state.pendingSummary === undefined) state.pendingSummary = null;
  const defaults = {
    musicVolume: 0.7,
    sfxVolume: 0.8,
    reduceMotion: false,
    reduceAudio: false,
    colorblindSafe: false,
    textScale: 1,
  };
  state.settings = { ...defaults, ...(state.settings ?? {}) };
  // Retired display preferences must never turn into scheduled work.
  if ("taskGroups" in state.settings) delete state.settings.taskGroups;
  if (!BLADE_STYLES.includes(state.settings.bladeStyle)) state.settings.bladeStyle = "steel";
  // textScale is written straight into a CSS custom property; an imported 999
  // or -1 would leave no in-app way back except wiping the save.
  const scale = Number(state.settings.textScale);
  state.settings.textScale = Number.isFinite(scale) ? Math.min(2, Math.max(0.7, scale)) : 1;
}

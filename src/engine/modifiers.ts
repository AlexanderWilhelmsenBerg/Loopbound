import type { ActionDef, ActionMethod, ContentIndex } from "../model/content";
import type { GameState, SchoolId } from "../model/types";

// ---------------------------------------------------------------------------
// Automatic mastery
// ---------------------------------------------------------------------------
// Doing a thing is what makes the protagonist better at that thing. There is
// no spendable prestige tree in the time-cost path anymore. Practice from the
// current loop counts immediately; settlement only makes those repetitions
// survive the rewind.

const MASTERY_MAX_SPEED = 6;
const MASTERY_SOFT_CAP_REPS = 8;

export function practiceReps(
  state: GameState,
  repId: string,
  includeThisLoop = true
): number {
  return (
    (state.persistent.muscleMemory.lifetimeReps[repId] ?? 0) +
    (includeThisLoop ? (state.loop.repsThisLoop[repId] ?? 0) : 0)
  );
}

/** Smooth capped growth with strong early gains and diminishing returns. */
export function masterySpeedFromReps(reps: number): number {
  const safe = Math.max(0, reps);
  return 1 + (MASTERY_MAX_SPEED - 1) * (1 - Math.exp(-safe / MASTERY_SOFT_CAP_REPS));
}

export function masterySpeedMultiplier(state: GameState, repId: string): number {
  return masterySpeedFromReps(practiceReps(state, repId));
}

/** Prefer the authored rep id when older content supplies one; otherwise the
 * primaryStat itself defines the practiced area. */
export function methodPracticeRepId(method: ActionMethod): string | null {
  const authored = (method.grants ?? []).find((grant) => grant.type === "muscleMemoryReps");
  if (authored?.type === "muscleMemoryReps") return authored.repId;
  if (method.primaryStat.startsWith("muscleMemory:")) {
    return `rep_${method.primaryStat.slice("muscleMemory:".length)}`;
  }
  if (method.primaryStat.startsWith("combatAptitude:")) {
    return `rep_${method.primaryStat.slice("combatAptitude:".length)}`;
  }
  return null;
}

export function methodMasterySpeedMultiplier(state: GameState, method: ActionMethod): number {
  const repId = method.practice?.repId ?? methodPracticeRepId(method);
  return repId ? masterySpeedMultiplier(state, repId) : 1;
}

/** Combat aptitude is just visible combat experience now, not a purchased rank. */
export function combatPracticeReps(state: GameState, skill = "swordplay", includeThisLoop = true): number {
  return practiceReps(state, `rep_${skill}`, includeThisLoop);
}

export function combatAptitudeLevel(state: GameState, skill = "swordplay"): number {
  return Math.floor(combatPracticeReps(state, skill));
}

export function combatAptitudeTimeFactor(state: GameState, skill = "swordplay"): number {
  return 1 / masterySpeedMultiplier(state, `rep_${skill}`);
}

/** Effective multiplier applied to a method's base time cost. Values below 1
 * mean the action is faster than its authored first-attempt duration. */
export function methodTimeMultiplier(
  state: GameState,
  _content: ContentIndex,
  method: ActionMethod
): number {
  let factor = 1 / methodMasterySpeedMultiplier(state, method);

  // A good blade does not teach technique, but it makes learned technique more
  // effective. The quartermaster sword therefore improves later sword actions
  // without granting permanent mastery by itself.
  if (
    method.primaryStat === "combatAptitude:swordplay" &&
    state.loop.worldState["has_better_sword"] === true
  ) {
    factor *= 0.8;
  }

  // Magic retains its own aptitude compression. Knowledge gates decide whether
  // the tier exists; repeated ordinary actions are handled by mastery above.
  if (method.primaryStat.startsWith("aptitude:")) {
    const school = method.primaryStat.slice("aptitude:".length) as SchoolId;
    const apt = state.persistent.aptitude[school];
    if (apt) {
      const content = _content;
      factor *= Math.pow(content.balance.aptitude.timeCompressionPerLevel, apt.level);
    }
  }

  return Math.max(0.02, factor);
}

/** Effective time cost of a method right now, honoring solved-puzzle flags. */
export function effectiveMethodTimeSec(
  state: GameState,
  content: ContentIndex,
  method: ActionMethod
): number {
  const base =
    method.onceSolvedFlag && state.flags[method.onceSolvedFlag] === true
      ? (method.onceSolvedTimeCostSec ?? method.baseTimeCostSec)
      : method.baseTimeCostSec;
  return Math.max(1, base * methodTimeMultiplier(state, content, method));
}

// ---------------------------------------------------------------------------
// Search-before-gather
// ---------------------------------------------------------------------------

export function searchesThisLoop(state: GameState, depositId: string): number {
  return state.loop.searchesThisLoop[depositId] ?? 0;
}

export function takenThisLoop(state: GameState, depositId: string): number {
  return state.loop.takenThisLoop[depositId] ?? 0;
}

export function depositDiscovered(state: GameState, content: ContentIndex, depositId: string): boolean {
  const dep = content.deposits[depositId];
  return !!dep && state.flags[dep.discoveredFlag] === true;
}

export function depositCap(state: GameState, content: ContentIndex, depositId: string): number {
  const dep = content.deposits[depositId];
  if (!dep) return Infinity;
  return dep.baseCapPerLoop + dep.capPerSearch * searchesThisLoop(state, depositId);
}

export function depositRemaining(state: GameState, content: ContentIndex, depositId: string): number {
  const cap = depositCap(state, content, depositId);
  if (!Number.isFinite(cap)) return Infinity;
  return Math.max(0, cap - takenThisLoop(state, depositId));
}

export function maxSearchesFor(content: ContentIndex, depositId: string): number {
  const dep = content.deposits[depositId];
  if (!dep) return 0;
  return dep.maxSearchesPerLoop ?? content.balance.search?.defaultMaxSearchesPerLoop ?? 4;
}

export function canSearchAgain(state: GameState, content: ContentIndex, depositId: string): boolean {
  return searchesThisLoop(state, depositId) < maxSearchesFor(content, depositId);
}

export function effectiveActionTimeSec(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod
): number {
  const base = effectiveMethodTimeSec(state, content, method);
  if (action.actionKind !== "search" || !action.depositId) return base;
  const growth = content.balance.search?.timeGrowth ?? 1.6;
  return Math.max(1, base * Math.pow(growth, searchesThisLoop(state, action.depositId)));
}

/** What the button should display as the total speed modifier from the authored
 * duration to the duration the player will actually pay right now. */
export function actionSpeedMultiplier(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod
): number {
  return Math.max(0.01, method.baseTimeCostSec / effectiveActionTimeSec(state, content, action, method));
}

// ---------------------------------------------------------------------------
// Travel familiarity
// ---------------------------------------------------------------------------

/** Route knowledge is local. Repeatedly leaving the Hollow teaches Hollow paths
 * and shortcuts; it does not make an unseen mountain road mysteriously faster. */
export function travelPracticeRepId(originRegionId: string): string {
  return `rep_travel_${originRegionId}`;
}

export function travelSpeedMultiplier(
  state: GameState,
  originRegionId = state.loop.currentRegionId
): number {
  return masterySpeedMultiplier(state, travelPracticeRepId(originRegionId));
}

export function travelTimeMultiplier(
  state: GameState,
  _content: ContentIndex,
  originRegionId = state.loop.currentRegionId
): number {
  return 1 / travelSpeedMultiplier(state, originRegionId);
}

export function effectiveTravelTimeSec(
  state: GameState,
  content: ContentIndex,
  baseTimeCostSec: number,
  originRegionId = state.loop.currentRegionId
): number {
  return Math.max(1, baseTimeCostSec * travelTimeMultiplier(state, content, originRegionId));
}

// ---------------------------------------------------------------------------
// Construction knowledge
// ---------------------------------------------------------------------------

/** Building is knowledge, not menu discovery. A work/generator is usable only
 * after a school tier explicitly teaches it or a story action sets the matching
 * generator_known_* flag. */
export function generatorLearned(
  state: GameState,
  content: ContentIndex,
  generatorId: string
): boolean {
  if (state.flags[`generator_known_${generatorId}`] === true) return true;

  for (const school of Object.values(content.schools)) {
    const level = state.persistent.aptitude[school.id]?.level ?? 0;
    for (const tier of school.tiers) {
      if (tier.tier <= level && tier.unlocksGenerators?.includes(generatorId)) return true;
    }
  }
  return false;
}

// The old Memory tree modified XP and yields. Those spendable upgrades are no
// longer part of progression; repetition changes time, while authored actions
// and magic aptitude control yields/XP.
export function xpMultiplier(_state: GameState, _content: ContentIndex, _school: SchoolId): number {
  return 1;
}

export function yieldMultiplier(_state: GameState, _content: ContentIndex, _resourceId: string): number {
  return 1;
}

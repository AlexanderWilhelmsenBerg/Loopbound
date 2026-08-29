import type { ActionDef, ActionMethod, ContentIndex } from "../model/content";
import type { GameState, SchoolId } from "../model/types";

// ---------------------------------------------------------------------------
// Skill-driven time compression (spec §6.7): both persistent axes (Muscle
// Memory upgrades and school Aptitude) multiply DOWN the time cost of actions
// and travel. The doom clock is fixed, so every second shaved is a second
// gained elsewhere in the loop.
// ---------------------------------------------------------------------------

function upgradeTimeFactor(state: GameState, content: ContentIndex, tags: string[]): number {
  let factor = 1;
  for (const [upgradeId, level] of Object.entries(state.persistent.muscleMemory.upgrades)) {
    if (level <= 0) continue;
    const def = content.muscleMemoryUpgrades[upgradeId];
    if (!def) continue;
    for (const eff of def.effects) {
      if (eff.kind === "timeMult" && (eff.appliesTo === "all" || tags.includes(eff.appliesTo))) {
        factor *= Math.pow(eff.perLevel, level);
      }
    }
  }
  return factor;
}

/** Effective multiplier applied to a method's base time cost. */
export function methodTimeMultiplier(
  state: GameState,
  content: ContentIndex,
  method: ActionMethod
): number {
  const tags = [
    `category:${method.animationCategory}`,
    `stat:${method.primaryStat}`,
  ];
  let factor = upgradeTimeFactor(state, content, tags);

  // Aptitude compression: school actions get faster as that school's tier
  // rises (this is also the "first-cast ramp shortens" rule of §6.5).
  if (method.primaryStat.startsWith("aptitude:")) {
    const school = method.primaryStat.slice("aptitude:".length) as SchoolId;
    const apt = state.persistent.aptitude[school];
    if (apt) {
      factor *= Math.pow(content.balance.aptitude.timeCompressionPerLevel, apt.level);
    }
  }
  return Math.max(0.05, factor);
}

/** Effective time cost of a method right now, honoring solved-puzzle flags (§7.7). */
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
// Search-before-gather: a region only yields what you have found in it. Each
// search this loop raises the cap; each one costs more than the last, so the
// question is always "is one more sweep worth the daylight?"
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

/** How much of this deposit the ground will give up this loop. */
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
  return dep?.maxSearchesPerLoop ?? content.balance.search?.defaultMaxSearchesPerLoop ?? 4;
}

export function canSearchAgain(state: GameState, content: ContentIndex, depositId: string): boolean {
  return searchesThisLoop(state, depositId) < maxSearchesFor(content, depositId);
}

/** Time cost of an action, including the rising price of repeat searches.
 *  Use this (not effectiveMethodTimeSec) wherever an ActionDef is in hand, so
 *  the button shows the real price before the player commits to it. */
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

/** Travel-edge multiplier (Muscle Memory "travel" lines). */
export function travelTimeMultiplier(state: GameState, content: ContentIndex): number {
  return Math.max(0.05, upgradeTimeFactor(state, content, ["travel", "category:travel_walk"]));
}

export function effectiveTravelTimeSec(
  state: GameState,
  content: ContentIndex,
  baseTimeCostSec: number
): number {
  return Math.max(1, baseTimeCostSec * travelTimeMultiplier(state, content));
}

/** Aptitude-XP multiplier from Muscle Memory upgrades (study focus lines). */
export function xpMultiplier(state: GameState, content: ContentIndex, school: SchoolId): number {
  let factor = 1;
  for (const [upgradeId, level] of Object.entries(state.persistent.muscleMemory.upgrades)) {
    if (level <= 0) continue;
    const def = content.muscleMemoryUpgrades[upgradeId];
    if (!def) continue;
    for (const eff of def.effects) {
      if (eff.kind === "xpMult" && (eff.school === "all" || eff.school === school)) {
        factor *= Math.pow(eff.perLevel, level);
      }
    }
  }
  return factor;
}

/** Resource-yield multiplier from Muscle Memory upgrades. */
export function yieldMultiplier(state: GameState, content: ContentIndex, resourceId: string): number {
  let factor = 1;
  for (const [upgradeId, level] of Object.entries(state.persistent.muscleMemory.upgrades)) {
    if (level <= 0) continue;
    const def = content.muscleMemoryUpgrades[upgradeId];
    if (!def) continue;
    for (const eff of def.effects) {
      if (eff.kind === "yieldMult" && eff.resourceId === resourceId) {
        factor *= Math.pow(eff.perLevel, level);
      }
    }
  }
  return factor;
}

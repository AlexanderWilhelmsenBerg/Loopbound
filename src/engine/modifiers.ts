import type { ActionDef, ActionMethod, ContentIndex, MasteryCurveConfig } from "../model/content";
import type { GameState, SchoolId } from "../model/types";

// ---------------------------------------------------------------------------
// Automatic mastery
// ---------------------------------------------------------------------------
// Practice has two layers:
//   1. exact task familiarity (fast growth), e.g. picking this herb patch;
//   2. broad group familiarity (slow growth), e.g. gathering in general.
// Both use smooth capped diminishing-return curves authored in balance.json.

const LEGACY_MASTERY_MAX_SPEED = 6;
const LEGACY_MASTERY_SOFT_CAP_REPS = 8;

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

export function masteryCurveSpeed(reps: number, curve: MasteryCurveConfig): number {
  const safe = Math.max(0, reps);
  const maxSpeed = Math.max(1, Number(curve.maxSpeed) || 1);
  const softCap = Math.max(0.001, Number(curve.softCapReps) || 1);
  return 1 + (maxSpeed - 1) * (1 - Math.exp(-safe / softCap));
}

/** Legacy helper retained for old tests/saves. New action timing uses the
 * content-authored task/group curves below. */
export function masterySpeedFromReps(reps: number): number {
  return masteryCurveSpeed(reps, {
    maxSpeed: LEGACY_MASTERY_MAX_SPEED,
    softCapReps: LEGACY_MASTERY_SOFT_CAP_REPS,
  });
}

export function masterySpeedMultiplier(state: GameState, repId: string): number {
  return masterySpeedFromReps(practiceReps(state, repId));
}

/** Old content often declares a broad rep id. We still award it for save
 * compatibility, but it no longer directly defines the full action speed. */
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

export function inferredMasteryGroup(action: ActionDef, method: ActionMethod): string | null {
  if (method.mastery?.groupId) return method.mastery.groupId;
  if (action.masteryGroup) return action.masteryGroup;
  if (action.actionKind === "gather") return "gathering";
  if (action.actionKind === "search") return "searching";

  const stat = method.primaryStat.toLowerCase();
  const animation = method.animationCategory.toLowerCase();
  if (stat.includes("combat") || animation.includes("combat")) return "combat";
  if (stat.includes("stealth") || animation.includes("stealth")) return "stealth";
  if (stat.includes("haggling") || animation.includes("social")) return "social";
  if (animation.includes("study") || animation.includes("puzzle") || stat.startsWith("aptitude:")) return "study";
  if (stat.includes("woodcraft")) return "woodcraft";
  return null;
}

export function taskPracticeRepId(action: ActionDef, method: ActionMethod): string {
  const id = method.mastery?.taskId ?? action.taskMasteryId ?? action.id;
  return `rep_task_${id}`;
}

export function groupPracticeRepId(groupId: string): string {
  return `rep_group_${groupId}`;
}

export interface ActionMasteryBreakdown {
  taskRepId: string;
  groupRepId: string | null;
  taskReps: number;
  groupReps: number;
  taskSpeed: number;
  groupSpeed: number;
  totalSpeed: number;
  taskRepGain: number;
  groupRepGain: number;
  groupId: string | null;
}

export function actionMasteryBreakdown(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod
): ActionMasteryBreakdown {
  const cfg = content.balance.mastery;
  const taskRepId = taskPracticeRepId(action, method);
  const groupId = inferredMasteryGroup(action, method);
  const groupRepId = groupId ? groupPracticeRepId(groupId) : null;
  const groupCfg = groupId ? cfg.groups[groupId] : undefined;

  const taskReps = practiceReps(state, taskRepId);
  const groupReps = groupRepId ? practiceReps(state, groupRepId) : 0;
  const taskSpeed = masteryCurveSpeed(taskReps, cfg.task);
  const groupSpeed = groupRepId
    ? masteryCurveSpeed(groupReps, {
        maxSpeed: groupCfg?.maxSpeed ?? cfg.group.maxSpeed,
        softCapReps: groupCfg?.softCapReps ?? cfg.group.softCapReps,
      })
    : 1;

  const totalSpeed = Math.min(Math.max(1, cfg.totalMaxSpeed), taskSpeed * groupSpeed);
  const taskRepGain = Math.max(
    0,
    method.mastery?.taskRepGain ?? action.taskRepGain ?? cfg.defaultTaskRepGain
  );
  const groupRepGain = groupRepId
    ? Math.max(
        0,
        method.mastery?.groupRepGain ??
          action.groupRepGain ??
          groupCfg?.repGain ??
          cfg.defaultGroupRepGain
      )
    : 0;

  return {
    taskRepId,
    groupRepId,
    taskReps,
    groupReps,
    taskSpeed,
    groupSpeed,
    totalSpeed,
    taskRepGain,
    groupRepGain,
    groupId,
  };
}

export function actionMasterySpeedMultiplier(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod
): number {
  return actionMasteryBreakdown(state, content, action, method).totalSpeed;
}

/** Combat aptitude is visible combat experience, not a purchased rank. */
export function combatPracticeReps(state: GameState, skill = "swordplay", includeThisLoop = true): number {
  const exact = practiceReps(state, `rep_task_${skill}`, includeThisLoop);
  const legacy = practiceReps(state, `rep_${skill}`, includeThisLoop);
  return Math.max(exact, legacy);
}

export function combatAptitudeLevel(state: GameState, skill = "swordplay"): number {
  return Math.floor(combatPracticeReps(state, skill));
}

export function combatAptitudeTimeFactor(state: GameState, skill = "swordplay"): number {
  return 1 / masterySpeedMultiplier(state, `rep_${skill}`);
}

/** Non-mastery method modifiers: equipment and magical aptitude. */
export function methodTimeMultiplier(
  state: GameState,
  content: ContentIndex,
  method: ActionMethod
): number {
  let factor = 1;

  // A good blade does not teach technique, but it makes learned technique more effective.
  if (
    method.primaryStat === "combatAptitude:swordplay" &&
    state.loop.worldState["has_better_sword"] === true
  ) {
    factor *= 0.8;
  }

  if (method.primaryStat.startsWith("aptitude:")) {
    const school = method.primaryStat.slice("aptitude:".length) as SchoolId;
    const apt = state.persistent.aptitude[school];
    if (apt) factor *= Math.pow(content.balance.aptitude.timeCompressionPerLevel, apt.level);
  }

  return Math.max(0.02, factor);
}

/** Effective method time without an action context. Primarily used by old
 * callers and puzzle/magic helpers; action timing should use effectiveActionTimeSec. */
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
  const solvedBase =
    method.onceSolvedFlag && state.flags[method.onceSolvedFlag] === true
      ? (method.onceSolvedTimeCostSec ?? method.baseTimeCostSec)
      : method.baseTimeCostSec;
  const mastery = actionMasterySpeedMultiplier(state, content, action, method);
  const methodFactor = methodTimeMultiplier(state, content, method);
  let effective = Math.max(1, (solvedBase * methodFactor) / mastery);

  if (action.actionKind === "search" && action.depositId) {
    const growth = content.balance.search?.timeGrowth ?? 1.6;
    effective *= Math.pow(growth, searchesThisLoop(state, action.depositId));
  }
  return Math.max(1, effective);
}

/** What the button displays from authored first-attempt duration to current cost. */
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

export const TRAVEL_GROUP_REP = "rep_group_travel";

export function travelSpeedMultiplier(
  state: GameState,
  content?: ContentIndex,
  originRegionId = state.loop.currentRegionId
): number {
  if (!content?.balance.mastery) return masterySpeedMultiplier(state, travelPracticeRepId(originRegionId));
  const cfg = content.balance.mastery;
  const groupCfg = cfg.groups.travel;
  const local = masteryCurveSpeed(practiceReps(state, travelPracticeRepId(originRegionId)), cfg.task);
  const broad = masteryCurveSpeed(practiceReps(state, TRAVEL_GROUP_REP), {
    maxSpeed: groupCfg?.maxSpeed ?? cfg.group.maxSpeed,
    softCapReps: groupCfg?.softCapReps ?? cfg.group.softCapReps,
  });
  return Math.min(cfg.totalMaxSpeed, local * broad);
}

export function travelTimeMultiplier(
  state: GameState,
  content: ContentIndex,
  originRegionId = state.loop.currentRegionId
): number {
  return 1 / travelSpeedMultiplier(state, content, originRegionId);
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

export function xpMultiplier(_state: GameState, _content: ContentIndex, _school: SchoolId): number {
  return 1;
}

export function yieldMultiplier(_state: GameState, _content: ContentIndex, _resourceId: string): number {
  return 1;
}

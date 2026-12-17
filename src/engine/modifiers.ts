import type {
  ActionDef,
  ActionMethod,
  ContentIndex,
  ExactMasteryCurveConfig,
  ExplorationMilestone,
  PersistentWorkDef,
  MasteryCurveConfig,
  TravelEdge,
} from "../model/content";
import { resolveActionSemantics } from "../model/content";
import type { ActiveTask, GameState, SchoolId } from "../model/types";
import { allConditionsMet } from "./conditions";
import { creditIntermediateUse, getSkillCompetence, intermediateFamiliarity, intermediateCourseSkill, learnedSkillSpeed, methodSkillTechniques, skillPerformanceSpeed } from "./skills";

const FOCUSED_TRAINING_MIN_SEC = 2 * 3600;
const TRAINING_RAMP_SEC = 30 * 60;
const MAX_TRAINING_PLAYBACK = 8;

function isSkillTraining(content: ContentIndex, action: ActionDef, method: ActionMethod): boolean {
  return resolveActionSemantics(action, method).category === "Train" &&
    (!!method.skillRelationship?.practice || !!intermediateCourseSkill(content, action.id));
}

export function isFocusedTraining(content: ContentIndex, action: ActionDef, method: ActionMethod, seconds: number): boolean {
  return seconds > FOCUSED_TRAINING_MIN_SEC && isSkillTraining(content, action, method);
}

/** This multiplier applies to foreground playback only. The task still lives,
 * earns practice, and meets deadlines in ordinary loop seconds. */
export function focusedTrainingSpeed(content: ContentIndex, task: ActiveTask | null): number {
  if (task?.kind !== "action" || !Number.isFinite(task.remainingLoopSec) || !Number.isFinite(task.totalLoopSec)) return 1;
  const action = content.actions[task.id];
  const method = action?.methods.find(candidate => candidate.id === task.methodId);
  if (!action || !method || !isFocusedTraining(content, action, method, task.totalLoopSec)) return 1;
  const elapsed = Math.max(0, task.totalLoopSec - task.remainingLoopSec);
  return Math.min(MAX_TRAINING_PLAYBACK, 1 + elapsed / TRAINING_RAMP_SEC);
}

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

export function isExactPracticeRepId(repId: string): boolean {
  return repId.startsWith("rep_task_") || repId.startsWith("rep_travel_");
}

/** Exact familiarity has a literal endpoint. Raw historical ledgers remain
 * untouched so old saves round-trip, while mechanics consume this derived value. */
export function effectiveExactReps(rawReps: number, curve: ExactMasteryCurveConfig): number {
  return Math.min(Math.max(0, rawReps), curve.hardCapReps);
}

export function exactPracticeReps(
  state: GameState,
  repId: string,
  curve: ExactMasteryCurveConfig,
  includeThisLoop = true
): number {
  return effectiveExactReps(practiceReps(state, repId, includeThisLoop), curve);
}

export function exactFamiliarityComplete(
  state: GameState,
  repId: string,
  curve: ExactMasteryCurveConfig
): boolean {
  return isExactPracticeRepId(repId) && exactPracticeReps(state, repId, curve) >= curve.hardCapReps;
}

/** Clamp a requested practice award only when it targets a shipped exact ledger.
 * Broad/legacy ledgers deliberately retain their existing unlimited award behavior. */
export function clampExactPracticeGain(
  state: GameState,
  repId: string,
  requestedGain: number,
  curve: ExactMasteryCurveConfig
): number {
  if (!isExactPracticeRepId(repId)) return requestedGain;
  if (!Number.isFinite(requestedGain) || requestedGain <= 0) return 0;
  const remaining = Math.max(0, curve.hardCapReps - exactPracticeReps(state, repId, curve));
  return Math.min(requestedGain, remaining);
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

  const taskReps = exactPracticeReps(state, taskRepId, cfg.task);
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

export interface ActionProgressionBreakdown {
  mastery: ActionMasteryBreakdown;
  training: boolean;
  familiarity: { skillId: string; speed: number }[];
  skillSpeed: number;
  activitySkillId: string | null;
  activitySkillSpeed: number;
  techniqueSpeed: number;
  techniques: { name: string; multiplier: number }[];
  totalSpeed: number;
}

function executionSkills(content: ContentIndex, action: ActionDef, method: ActionMethod) {
  const category = method.category ?? action.category;
  const training = isSkillTraining(content, action, method);
  const primary = !training && method.skillRelationship?.performance === "time" ? method.skillRelationship.skillId : null;
  const activity = category === "Explore" ? "tracking" : category === "Study" ? "magic_sense" : null;
  const skillIds = [primary, activity].filter((id, i, ids): id is string => !!id && ids.indexOf(id) === i);
  return { training, primary, activity, skillIds };
}

export function creditFieldFamiliarity(state: GameState, content: ContentIndex, action: ActionDef, method: ActionMethod, fraction: number) {
  for (const id of executionSkills(content, action, method).skillIds) creditIntermediateUse(state, content, id, fraction);
}

/** Execution bonuses multiply outside the familiarity cap. A timed drill
 * always lasts the authored interval, regardless of the learner's history. */
export function actionProgressionBreakdown(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod
): ActionProgressionBreakdown {
  const mastery = actionMasteryBreakdown(state, content, action, method);
  const { training, primary, activity: activitySkillId, skillIds } = executionSkills(content, action, method);
  const skillSpeed = primary ? skillPerformanceSpeed(state, content, method) : 1;
  const activitySkillSpeed = activitySkillId && activitySkillId !== primary
    ? learnedSkillSpeed(state, content, activitySkillId) : 1;
  const familiarity = skillIds.flatMap(skillId => {
    const record = intermediateFamiliarity(state, content, skillId);
    return record ? [{ skillId, speed: record.speed }] : [];
  });
  const intermediateSpeed = familiarity.reduce((speed, record) => speed * record.speed, 1);
  const cap = Math.max(1, content.balance.skillLearning?.combinedProgressionMaxSpeed ?? 8);
  const techniques = training ? [] : methodSkillTechniques(state, content, method, activitySkillId);
  const techniqueSpeed = techniques.reduce((speed, technique) => speed * technique.multiplier, 1);
  return {
    mastery,
    training,
    familiarity,
    skillSpeed,
    activitySkillId,
    activitySkillSpeed,
    techniqueSpeed,
    techniques,
    totalSpeed: training ? 1 : Math.min(cap, mastery.totalSpeed) * skillSpeed * activitySkillSpeed * intermediateSpeed * techniqueSpeed,
  };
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

/** Deposits in a region with an exploration track are revealed by exploring it,
 * never by searching. Everywhere else — the orchard above all — searching still
 * makes the discovery, because nothing else there ever could. */
export function depositDiscoveredBySearch(content: ContentIndex, depositId: string): boolean {
  const dep = content.deposits[depositId];
  if (!dep) return false;
  return !content.regions[dep.regionId]?.exploration;
}

// ---------------------------------------------------------------------------
// Exploration
// ---------------------------------------------------------------------------
// Exploration discovers that a thing exists; search raises how much you can
// take this loop; gathering takes it. Progress is permanent and per region.

export function explorationKey(regionId: string): string {
  return `explore_${regionId}`;
}

export function explorationActionId(regionId: string): string {
  return `act_explore_${regionId}`;
}

/** Ledger key recording that a milestone's effects have been applied. Progress
 *  alone cannot answer that: a milestone authored at or below a save's current
 *  progress is never crossed again, and a fully surveyed region never moves. */
export function explorationMilestoneKey(milestoneId: string): string {
  return `milestone_${milestoneId}`;
}

export function milestoneResolved(state: GameState, milestoneId: string): boolean {
  return (state.persistent.progress?.[explorationMilestoneKey(milestoneId)] ?? 0) > 0;
}

/** Whether this region's exploration track is something the player is allowed
 *  to know about yet. One gate, two presentations: the generated Explore action
 *  carries the same `visibleIf`, and the knowledge card must not narrate a
 *  survey — not even "0% surveyed" — while the walk is still withheld. */
export function explorationVisible(
  state: GameState,
  content: ContentIndex,
  regionId: string
): boolean {
  const exploration = content.regions[regionId]?.exploration;
  return !!exploration && allConditionsMet(state, content, exploration.visibleIf);
}

export function explorationProgress(state: GameState, regionId: string): number {
  const raw = state.persistent.progress?.[explorationKey(regionId)] ?? 0;
  return Number.isFinite(raw) ? Math.min(100, Math.max(0, raw)) : 0;
}

export function sweepsThisLoop(state: GameState, regionId: string): number {
  return state.loop.sweepsThisLoop?.[regionId] ?? 0;
}

export function pausedSurveyAttempt(state: GameState, action: ActionDef, method: ActionMethod) {
  if (action.actionKind !== "explore" || !validActionPersistentWork(action)) return null;
  const attempt = state.loop.surveyAttempts?.[action.regionId];
  if (!attempt || attempt.actionId !== action.id || attempt.methodId !== method.id ||
    !Number.isFinite(attempt.totalLoopSec) || attempt.totalLoopSec <= 0 ||
    !Number.isFinite(attempt.remainingLoopSec) || attempt.remainingLoopSec <= 0 ||
    attempt.remainingLoopSec > attempt.totalLoopSec ||
    !Number.isFinite(attempt.workGainUnits) || attempt.workGainUnits <= 0 ||
    attempt.workGainUnits > action.persistentWork!.unitsPerAction) return null;
  return attempt;
}

/** There is no artificial per-loop survey quota. Time, danger, and the
 *  escalating cost of revisiting already-known ground constrain the player. */
export function canSweepAgain(state: GameState, _content: ContentIndex, regionId: string): boolean {
  return explorationProgress(state, regionId) < 100;
}

/** All work projects share the same persistent numeric ledger. A research
 *  project's key must be independent of the region survey key, including on
 *  imported saves already at 100% survey. */
export function validPersistentWork(work: PersistentWorkDef | undefined): boolean {
  return !!work &&
    /^(work_[a-zA-Z0-9_]+|explore_[a-zA-Z0-9_]+)$/.test(work.key) &&
    Number.isFinite(work.goal) && work.goal > 0 &&
    Number.isFinite(work.unitsPerAction) && work.unitsPerAction > 0 &&
    work.unitsPerAction <= work.goal;
}

/** Guard the distinction between a region's legacy survey and independently
 *  authored investigations, even when imported editable content is malformed. */
export function validActionPersistentWork(action: ActionDef): boolean {
  const work = action.persistentWork;
  if (!validPersistentWork(work) || !work) return false;
  return action.actionKind === "explore"
    ? work.key === explorationKey(action.regionId) && work.goal === 100
    : work.key.startsWith("work_");
}

export function persistentWorkProgress(state: GameState, work: PersistentWorkDef): number {
  if (!validPersistentWork(work)) return 0;
  const raw = state.persistent.progress?.[work.key] ?? 0;
  return typeof raw === "number" && Number.isFinite(raw)
    ? Math.max(0, Math.min(work.goal, raw))
    : 0;
}

export function persistentWorkRemaining(state: GameState, work: PersistentWorkDef): number {
  return Math.max(0, work.goal - persistentWorkProgress(state, work));
}

/** Milestones at or below current progress. Progress only ever rises, so this
 * doubles as "already revealed". */
export function revealedMilestones(
  state: GameState,
  content: ContentIndex,
  regionId: string
): ExplorationMilestone[] {
  const progress = explorationProgress(state, regionId);
  return (content.regions[regionId]?.exploration?.milestones ?? []).filter(
    (milestone) => milestone.percent <= progress
  );
}

export function explorationTierHint(
  state: GameState,
  content: ContentIndex,
  regionId: string
): string | null {
  const progress = explorationProgress(state, regionId);
  let best: { atPercent: number; text: string } | null = null;
  for (const hint of content.regions[regionId]?.exploration?.tierHints ?? []) {
    if (hint.atPercent <= progress && (!best || hint.atPercent > best.atPercent)) best = hint;
  }
  return best?.text ?? null;
}

export function effectiveActionTimeSec(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod
): number {
  const work = action.persistentWork;
  if (work && validActionPersistentWork(action) && intermediateCourseSkill(content, action.id)) {
    const workInShift = Math.min(work.unitsPerAction, persistentWorkRemaining(state, work));
    return Math.max(1, method.baseTimeCostSec * workInShift / work.unitsPerAction);
  }
  const pausedSurvey = pausedSurveyAttempt(state, action, method);
  if (pausedSurvey) return pausedSurvey.remainingLoopSec;
  const solvedBase =
    method.onceSolvedFlag && state.flags[method.onceSolvedFlag] === true
      ? (method.onceSolvedTimeCostSec ?? method.baseTimeCostSec)
      : method.baseTimeCostSec;
  const progression = actionProgressionBreakdown(state, content, action, method);
  const methodFactor = methodTimeMultiplier(state, content, method);
  const pursuit = method.skillRelationship;
  const pursuitTime = pursuit?.pursuitSecPerCompetence
    ? pursuit.pursuitSecPerCompetence * Math.min(getSkillCompetence(state, pursuit.skillId), content.balance.skillLearning.competenceMax)
    : 0;
  let effective = Math.max(1, ((solvedBase + pursuitTime) * methodFactor) / progression.totalSpeed);

  if (action.actionKind === "search" && action.depositId) {
    const growth = content.balance.search?.timeGrowth ?? 1.6;
    effective *= Math.pow(growth, searchesThisLoop(state, action.depositId));
  }
  if (action.actionKind === "explore") {
    // Same escalating shape as a repeat search, plus a permanent term: the
    // more of a place you have already walked, the further you have to go to
    // reach ground you have not.
    const cfg = content.balance.exploration;
    const growth = cfg?.timeGrowth ?? 1.5;
    const divisor = Math.max(1, cfg?.crossLoopTimePenaltyDivisor ?? 200);
    effective *= Math.pow(growth, sweepsThisLoop(state, action.regionId));
    effective *= 1 + explorationProgress(state, action.regionId) / divisor;
  }
  if (action.persistentWork && validActionPersistentWork(action)) {
    // A partly finished project needs only the outstanding work, never another
    // full sweep. This applies equally to research and region surveys.
    const work = action.persistentWork;
    const remaining = persistentWorkRemaining(state, work);
    effective *= Math.min(work.unitsPerAction, remaining) / work.unitsPerAction;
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

/** Route familiarity is local. Repeatedly leaving the Hollow teaches execution
 * of Hollow departures; it does not create discovery Knowledge or speed an unseen road. */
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
  const local = masteryCurveSpeed(exactPracticeReps(state, travelPracticeRepId(originRegionId), cfg.task), cfg.task);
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

export interface ResolvedTravelEdgeTime {
  /** Authored fallback or the active conditional replacement, before Mastery. */
  baseTimeCostSec: number;
  /** Final route duration after the normal local + broad Travel Mastery curve. */
  effectiveTimeSec: number;
  /** Presentation copy exists only while the override conditions legitimately pass. */
  activeLabel: string | null;
}

/** Canonical route timing resolver shared by execution, Survival projection and UI.
 *  A conditional base is selected first, then normal Travel Mastery applies exactly once. */
export function resolveTravelEdgeTime(
  state: GameState,
  content: ContentIndex,
  edge: TravelEdge,
  originRegionId = state.loop.currentRegionId
): ResolvedTravelEdgeTime {
  const rawOverride = edge.baseTimeOverride as unknown;
  let activeOverride: NonNullable<TravelEdge["baseTimeOverride"]> | null = null;

  if (rawOverride && typeof rawOverride === "object" && !Array.isArray(rawOverride)) {
    const candidate = rawOverride as Partial<NonNullable<TravelEdge["baseTimeOverride"]>>;
    const conditions = candidate.conditions;
    const validConditions =
      Array.isArray(conditions) &&
      conditions.length > 0 &&
      conditions.every(
        (condition) => !!condition && typeof condition === "object" && !Array.isArray(condition)
      );
    const validOverride =
      validConditions &&
      typeof candidate.baseTimeCostSec === "number" &&
      Number.isFinite(candidate.baseTimeCostSec) &&
      candidate.baseTimeCostSec > 0 &&
      typeof candidate.activeLabel === "string" &&
      candidate.activeLabel.trim().length > 0;

    if (
      validOverride &&
      allConditionsMet(
        state,
        content,
        conditions as NonNullable<TravelEdge["baseTimeOverride"]>["conditions"]
      )
    ) {
      activeOverride = candidate as NonNullable<TravelEdge["baseTimeOverride"]>;
    }
  }

  const baseTimeCostSec = activeOverride?.baseTimeCostSec ?? edge.baseTimeCostSec;
  return {
    baseTimeCostSec,
    effectiveTimeSec: effectiveTravelTimeSec(state, content, baseTimeCostSec, originRegionId),
    activeLabel: activeOverride?.activeLabel ?? null,
  };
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

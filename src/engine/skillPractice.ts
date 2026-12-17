import type { ActionDef, ActionMethod, ContentIndex } from "../model/content";
import type { GameState } from "../model/types";
import { actionMasteryBreakdown, masteryCurveSpeed } from "./modifiers";
import {
  applySkillPractice,
  classifySkillLearningState,
  fixedSkillChallengeRelevance,
  getSkillCompetence,
  getOrdinarySkillPracticeCeiling,
  isSkillKnown,
  setSkillKnown,
  skillPracticeEpisodeGainKey,
  type SkillLearningReason,
  type SkillLearningResult,
} from "./skills";

const EPISODE_REASON_PREFIX = "skillPracticeReason:";
const DANGEROUS_RELEVANCE_PREFIX = "skillPracticeDangerRelevance:";
const DANGEROUS_RELEVANCE_REMAINING_PREFIX = "skillPracticeDangerWindowRemaining:";
const DANGEROUS_RELEVANCE_WINDOW_SEC = 30;
const WINDOW_EPSILON_SEC = 1e-9;

function hasOwn(record: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function episodeReasonKey(actionId: string, methodId: string, skillId: string): string {
  return `${EPISODE_REASON_PREFIX}${actionId}:${methodId}:${skillId}`;
}

function dangerousRelevanceKey(actionId: string, methodId: string, skillId: string): string {
  return `${DANGEROUS_RELEVANCE_PREFIX}${actionId}:${methodId}:${skillId}`;
}

function dangerousWindowRemainingKey(actionId: string, methodId: string, skillId: string): string {
  return `${DANGEROUS_RELEVANCE_REMAINING_PREFIX}${actionId}:${methodId}:${skillId}`;
}

function clearDangerousRelevanceWindow(
  state: GameState,
  actionId: string,
  methodId: string,
  skillId: string
): void {
  delete state.loop.worldState[dangerousRelevanceKey(actionId, methodId, skillId)];
  delete state.loop.worldState[dangerousWindowRemainingKey(actionId, methodId, skillId)];
}

function qualifyingRelationship(content: ContentIndex, method: ActionMethod) {
  const relationship = method.skillRelationship;
  if (!relationship?.practice) return null;
  if (!hasOwn(content.skills, relationship.skillId)) return null;
  return relationship;
}

export function beginSkillPracticeEpisode(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod
): void {
  const relationship = qualifyingRelationship(content, method);
  if (!relationship) return;
  state.loop.worldState[
    skillPracticeEpisodeGainKey(action.id, method.id, relationship.skillId)
  ] = 0;
  delete state.loop.worldState[episodeReasonKey(action.id, method.id, relationship.skillId)];
  clearDangerousRelevanceWindow(state, action.id, method.id, relationship.skillId);
}

export function skillPracticeRelevance(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod
): number {
  const relationship = qualifyingRelationship(content, method);
  if (!relationship) return 0;
  const profiles = content.balance?.skillLearning?.challengeProfiles;
  if (!profiles || typeof profiles !== "object") return 0;
  const profileId = relationship.practice!.challengeProfileId;
  if (!hasOwn(profiles, profileId)) return 0;
  const profile = profiles[profileId];
  if (!profile || typeof profile !== "object" || Array.isArray(profile)) return 0;
  if (profile.kind === "adaptive") return 1;
  if (profile.kind !== "fixedCapability") return 0;
  if (typeof profile.masteryGroupId !== "string" || profile.masteryGroupId.trim().length === 0) return 0;

  const masteryConfig = content.balance?.mastery;
  const masteryGroups = masteryConfig?.groups;
  if (!masteryConfig || !masteryGroups || typeof masteryGroups !== "object") return 0;
  if (!hasOwn(masteryGroups, profile.masteryGroupId)) return 0;
  const groupConfig = masteryGroups[profile.masteryGroupId];
  if (!groupConfig || typeof groupConfig !== "object" || Array.isArray(groupConfig)) return 0;
  const defaultGroup = masteryConfig.group;
  if (!defaultGroup || typeof defaultGroup !== "object") return 0;
  const groupMaxSpeed = groupConfig.maxSpeed ?? defaultGroup.maxSpeed;
  const groupSoftCap = groupConfig.softCapReps ?? defaultGroup.softCapReps;
  if (
    !Number.isFinite(groupMaxSpeed) || groupMaxSpeed < 1 ||
    !Number.isFinite(groupSoftCap) || groupSoftCap <= 0
  ) return 0;

  const mastery = actionMasteryBreakdown(state, content, action, method);
  if (!mastery.groupId || mastery.groupId !== profile.masteryGroupId) return 0;
  const groupSpeed = mastery.groupRepId
    ? masteryCurveSpeed(mastery.groupReps, {
        maxSpeed: groupMaxSpeed,
        softCapReps: groupSoftCap,
      })
    : 1;

  return fixedSkillChallengeRelevance(profile, {
    competence: getSkillCompetence(state, relationship.skillId),
    exactTaskReps: mastery.taskReps,
    exactHardCapReps: content.balance.mastery.task.hardCapReps,
    broadGroupSpeed: groupSpeed,
    broadGroupMaxSpeed: groupMaxSpeed,
  });
}

function recordSkillPracticeResult(
  state: GameState,
  action: ActionDef,
  method: ActionMethod,
  skillId: string,
  result: SkillLearningResult
): SkillLearningResult {
  const gainKey = skillPracticeEpisodeGainKey(action.id, method.id, skillId);
  const priorGain = Number(state.loop.worldState[gainKey] ?? 0);
  state.loop.worldState[gainKey] =
    (Number.isFinite(priorGain) && priorGain > 0 ? priorGain : 0) + result.gain;

  const reasonKey = episodeReasonKey(action.id, method.id, skillId);
  const priorReason = state.loop.worldState[reasonKey];
  if (result.reason === "selfTaughtLimit" || priorReason !== "selfTaughtLimit") {
    state.loop.worldState[reasonKey] = result.reason;
  }
  return result;
}

function creditSkillPracticeAtRelevance(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod,
  livedLoopSec: number,
  relevance: number
): SkillLearningResult | null {
  const relationship = qualifyingRelationship(content, method);
  if (!relationship) return null;
  const result = applySkillPractice(state, content, method, livedLoopSec, relevance,
    (method.category ?? action.category) === "Train");
  return result
    ? recordSkillPracticeResult(state, action, method, relationship.skillId, result)
    : null;
}

export function creditSkillPractice(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod,
  livedLoopSec: number
): SkillLearningResult | null {
  return creditSkillPracticeAtRelevance(
    state,
    content,
    action,
    method,
    livedLoopSec,
    skillPracticeRelevance(state, content, action, method)
  );
}

function dangerousRelevanceWindow(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod
): { relevance: number; remainingSec: number } | null {
  const relationship = qualifyingRelationship(content, method);
  if (!relationship) return null;

  const relevanceKey = dangerousRelevanceKey(action.id, method.id, relationship.skillId);
  const remainingKey = dangerousWindowRemainingKey(action.id, method.id, relationship.skillId);
  const storedRelevance = Number(state.loop.worldState[relevanceKey]);
  const storedRemaining = Number(state.loop.worldState[remainingKey]);

  if (
    Number.isFinite(storedRelevance) &&
    storedRelevance >= 0 &&
    storedRelevance <= 1 &&
    Number.isFinite(storedRemaining) &&
    storedRemaining > WINDOW_EPSILON_SEC &&
    storedRemaining <= DANGEROUS_RELEVANCE_WINDOW_SEC
  ) {
    return { relevance: storedRelevance, remainingSec: storedRemaining };
  }

  const relevance = skillPracticeRelevance(state, content, action, method);
  state.loop.worldState[relevanceKey] = relevance;
  state.loop.worldState[remainingKey] = DANGEROUS_RELEVANCE_WINDOW_SEC;
  return { relevance, remainingSec: DANGEROUS_RELEVANCE_WINDOW_SEC };
}

/**
 * Dangerous execution keeps the existing 30-second relevance cadence even when
 * callers split the same lived interval into smaller advanceLoop() chunks.
 * Mastery and Health still accrue immediately; only the relevance snapshot is
 * held until this canonical window is exhausted.
 */
export function dangerousSkillPracticeStepLimit(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod
): number {
  return dangerousRelevanceWindow(state, content, action, method)?.remainingSec
    ?? Number.POSITIVE_INFINITY;
}

export function creditDangerousSkillPractice(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod,
  livedLoopSec: number
): SkillLearningResult | null {
  const relationship = qualifyingRelationship(content, method);
  if (!relationship) return null;
  const window = dangerousRelevanceWindow(state, content, action, method);
  if (!window) return null;

  const result = creditSkillPracticeAtRelevance(
    state,
    content,
    action,
    method,
    livedLoopSec,
    window.relevance
  );

  const remaining = Math.max(0, window.remainingSec - Math.max(0, livedLoopSec));
  if (remaining <= WINDOW_EPSILON_SEC) {
    clearDangerousRelevanceWindow(state, action.id, method.id, relationship.skillId);
  } else {
    state.loop.worldState[
      dangerousWindowRemainingKey(action.id, method.id, relationship.skillId)
    ] = remaining;
  }
  return result;
}

export interface ResolvedSkillPracticeEpisode {
  skillId: string;
  recognizedNow: boolean;
  /** Competence at the start of the resolved episode, after any prior episodes. */
  before: number;
  /** Authoritative resolved ceiling at the end of the episode. */
  ceiling: number;
  gain: number;
  reason: SkillLearningReason;
  state: SkillLearningResult["state"];
}

/** Resolve a truthful terminal outcome. Cancellation deliberately does not call
 * this: already-earned competence stays, but the Skill remains hidden until a
 * later qualifying episode actually resolves. */
export function resolveSkillPracticeEpisode(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod
): ResolvedSkillPracticeEpisode | null {
  const relationship = qualifyingRelationship(content, method);
  if (!relationship) return null;
  if (!hasOwn(content.skills, relationship.skillId)) return null;
  const skill = content.skills[relationship.skillId];
  const gainKey = skillPracticeEpisodeGainKey(action.id, method.id, skill.id);
  const reasonKey = episodeReasonKey(action.id, method.id, skill.id);
  const rawGain = Number(state.loop.worldState[gainKey] ?? 0);
  const gain = Number.isFinite(rawGain) && rawGain > 0 ? rawGain : 0;
  const competence = getSkillCompetence(state, skill.id);
  const ceiling = getOrdinarySkillPracticeCeiling(state, content, skill.id);
  const finalReason: SkillLearningReason =
    competence >= ceiling
      ? "selfTaughtLimit"
      : state.loop.worldState[reasonKey] === "challengeIrrelevant"
        ? "challengeIrrelevant"
        : gain > 0
          ? "learned"
          : "notPractice";
  // An abandoned first drill can leave a full bar with no recognition.
  // Completing a real drill then demonstrates what the player already learnt.
  const demonstrated = (method.category ?? action.category) === "Train" &&
    ceiling > 0 && competence >= ceiling && state.loop.worldState[reasonKey] === "selfTaughtLimit";
  const recognizedNow = (gain > 0 || demonstrated) && !isSkillKnown(state, skill.id)
    ? setSkillKnown(state, skill.id)
    : false;

  delete state.loop.worldState[gainKey];
  delete state.loop.worldState[reasonKey];
  clearDangerousRelevanceWindow(state, action.id, method.id, skill.id);

  return {
    skillId: skill.id,
    recognizedNow,
    before: competence - gain,
    ceiling,
    gain,
    reason: finalReason,
    state: classifySkillLearningState(competence, ceiling),
  };
}

export function abandonSkillPracticeEpisode(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod
): void {
  const relationship = qualifyingRelationship(content, method);
  if (!relationship) return;
  delete state.loop.worldState[
    skillPracticeEpisodeGainKey(action.id, method.id, relationship.skillId)
  ];
  delete state.loop.worldState[episodeReasonKey(action.id, method.id, relationship.skillId)];
  clearDangerousRelevanceWindow(state, action.id, method.id, relationship.skillId);
}

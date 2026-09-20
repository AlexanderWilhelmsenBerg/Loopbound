import type { ActionDef, ActionMethod, ContentIndex } from "../model/content";
import type { GameState } from "../model/types";
import { actionMasteryBreakdown, masteryCurveSpeed } from "./modifiers";
import {
  applySkillPractice,
  classifySkillLearningState,
  fixedSkillChallengeRelevance,
  getSkillCompetence,
  getSkillCeiling,
  isSkillKnown,
  setSkillKnown,
  skillPracticeEpisodeGainKey,
  type SkillLearningReason,
  type SkillLearningResult,
} from "./skills";

const EPISODE_REASON_PREFIX = "skillPracticeReason:";

function hasOwn(record: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function episodeReasonKey(actionId: string, methodId: string, skillId: string): string {
  return `${EPISODE_REASON_PREFIX}${actionId}:${methodId}:${skillId}`;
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

export function creditSkillPractice(
  state: GameState,
  content: ContentIndex,
  action: ActionDef,
  method: ActionMethod,
  livedLoopSec: number
): SkillLearningResult | null {
  const relationship = qualifyingRelationship(content, method);
  if (!relationship) return null;
  const result = applySkillPractice(
    state,
    content,
    method,
    livedLoopSec,
    skillPracticeRelevance(state, content, action, method)
  );
  if (!result) return null;

  const gainKey = skillPracticeEpisodeGainKey(action.id, method.id, relationship.skillId);
  const priorGain = Number(state.loop.worldState[gainKey] ?? 0);
  state.loop.worldState[gainKey] =
    (Number.isFinite(priorGain) && priorGain > 0 ? priorGain : 0) + result.gain;

  const reasonKey = episodeReasonKey(action.id, method.id, relationship.skillId);
  const priorReason = state.loop.worldState[reasonKey];
  if (result.reason === "selfTaughtLimit" || priorReason !== "selfTaughtLimit") {
    state.loop.worldState[reasonKey] = result.reason;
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
  const ceiling = getSkillCeiling(state, content, skill.id);
  const finalReason: SkillLearningReason =
    competence >= ceiling
      ? "selfTaughtLimit"
      : state.loop.worldState[reasonKey] === "challengeIrrelevant"
        ? "challengeIrrelevant"
        : gain > 0
          ? "learned"
          : "notPractice";
  const recognizedNow = gain > 0 && !isSkillKnown(state, skill.id)
    ? setSkillKnown(state, skill.id)
    : false;

  delete state.loop.worldState[gainKey];
  delete state.loop.worldState[reasonKey];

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
}

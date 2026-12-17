import {
  SKILL_RANKS,
  type SkillRank,
} from "../model/content";
import type {
  ActionDef,
  ActionMethod,
  ContentIndex,
  FixedCapabilitySkillChallengeProfile,
  PerSkillLearningConfig,
} from "../model/content";
import type { GameState } from "../model/types";

function hasOwn(record: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

const SKILL_PREFIX = "skill:";
const SKILL_COMPETENCE_SUFFIX = ":competence";
const SKILL_CEILING_SUFFIX = ":ceiling";
const SKILL_KNOWN_SUFFIX = ":known";
const SKILL_LOOP_GAIN_SUFFIX = ":gainThisLoop";
const SKILL_EPISODE_GAIN_PREFIX = "skillPracticeEpisode:";

export type SkillLearningState =
  | "Learning through practice"
  | "Learning more slowly"
  | "Near the limit of self-teaching"
  | "Self-taught limit reached";

export type SkillLearningReason =
  | "learned"
  | "selfTaughtLimit"
  | "challengeIrrelevant"
  | "notPractice";

export interface SkillLearningResult {
  skillId: string;
  before: number;
  after: number;
  gain: number;
  ceiling: number;
  relevance: number;
  state: SkillLearningState;
  reason: SkillLearningReason;
}

export interface FixedChallengeCapability {
  competence: number;
  exactTaskReps: number;
  exactHardCapReps: number;
  broadGroupSpeed: number;
  broadGroupMaxSpeed: number;
}

export interface SkillLearningSnapshot {
  skillId: string;
  competence: number;
  ceiling: number;
  rank: SkillRank;
  trainingLimit: SkillRank;
  gainThisLoop: number;
  state: SkillLearningState;
  progress: { from: SkillRank; to?: SkillRank; percent: number; awaitingTeacher: boolean };
}

export type { SkillRank } from "../model/content";

function rankMilestones(tuning: PerSkillLearningConfig): readonly number[] {
  return [0, tuning.intermediateThreshold ?? 50, 70, 85, 100];
}

function rankIndexAt(value: number, milestones: readonly number[]): number {
  return milestones.reduce((current, minimum, index) => value >= minimum ? index : current, 0);
}

/** Authoritative persistent-progress key for one mundane Skill competence value. */
export function skillCompetenceKey(skillId: string): string {
  return `${SKILL_PREFIX}${skillId}${SKILL_COMPETENCE_SUFFIX}`;
}

export function skillCeilingKey(skillId: string): string {
  return `${SKILL_PREFIX}${skillId}${SKILL_CEILING_SUFFIX}`;
}

export function skillKnownKey(skillId: string): string {
  return `${SKILL_PREFIX}${skillId}${SKILL_KNOWN_SUFFIX}`;
}

export function skillLoopGainKey(skillId: string): string {
  return `${SKILL_PREFIX}${skillId}${SKILL_LOOP_GAIN_SUFFIX}`;
}

export function skillPracticeEpisodeGainKey(actionId: string, methodId: string, skillId: string): string {
  return `${SKILL_EPISODE_GAIN_PREFIX}${actionId}:${methodId}:${skillId}`;
}

/** Skill competence is persistent, sparse, non-negative and finite. Malformed values fail closed. */
export function getSkillCompetence(state: Pick<GameState, "persistent">, skillId: string): number {
  if (typeof skillId !== "string" || skillId.trim().length === 0) return 0;
  const value = state.persistent.progress?.[skillCompetenceKey(skillId)] as unknown;
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

export function setSkillCompetence(state: Pick<GameState, "persistent">, skillId: string, value: number): void {
  if (typeof skillId !== "string" || skillId.trim().length === 0) return;
  if (!Number.isFinite(value) || value < 0) return;
  state.persistent.progress[skillCompetenceKey(skillId)] = value;
}

function resolvedPerSkillLearningConfig(
  content: ContentIndex,
  skillId: string
): PerSkillLearningConfig | null {
  const cfg = content.balance?.skillLearning;
  if (!cfg || typeof cfg !== "object") return null;
  const competenceMax = cfg.competenceMax;
  const tunings = cfg.skills;
  if (!tunings || typeof tunings !== "object") return null;
  if (!hasOwn(content.skills, skillId) || !hasOwn(tunings, skillId)) return null;
  const learning = tunings[skillId];
  if (!learning || typeof learning !== "object" || Array.isArray(learning)) return null;
  const intermediate = rankMilestones(learning)[1];
  if (
    !Number.isFinite(competenceMax) ||
    competenceMax <= 0 ||
    competenceMax > 100 ||
    !Number.isFinite(learning.selfTaughtCeiling) ||
    learning.selfTaughtCeiling <= 0 ||
    learning.selfTaughtCeiling > competenceMax ||
    !Number.isFinite(intermediate) ||
    intermediate <= learning.selfTaughtCeiling ||
    intermediate > Math.min(competenceMax, 50) ||
    !Number.isFinite(learning.baseRatePerEffectiveHour) ||
    learning.baseRatePerEffectiveHour <= 0 ||
    !Number.isFinite(learning.plateauSnap) ||
    learning.plateauSnap < 0 ||
    learning.plateauSnap > competenceMax
  ) {
    return null;
  }
  return learning;
}

export function getSkillCeiling(
  state: Pick<GameState, "persistent">,
  content: ContentIndex,
  skillId: string
): number {
  const learning = resolvedPerSkillLearningConfig(content, skillId);
  const competenceMax = content.balance.skillLearning.competenceMax;
  if (!learning || !Number.isFinite(competenceMax)) return 0;
  const baseline = learning.selfTaughtCeiling;
  const stored = state.persistent.progress?.[skillCeilingKey(skillId)] as unknown;
  return typeof stored === "number" &&
    Number.isFinite(stored) &&
    stored >= baseline &&
    stored <= competenceMax
    ? stored
    : baseline;
}

/** Keep legacy instruction values, but stop practice at the latest full rank
 * milestone they authorize. Partial instruction before Intermediate is valid. */
export function getSkillPracticeCeiling(state: Pick<GameState, "persistent">, content: ContentIndex, skillId: string): number {
  const ceiling = getSkillCeiling(state, content, skillId);
  const tuning = resolvedPerSkillLearningConfig(content, skillId);
  if (!tuning) return ceiling;
  const milestones = rankMilestones(tuning);
  const authorizedRank = rankIndexAt(ceiling, milestones);
  return authorizedRank > 0 ? milestones[authorizedRank] : ceiling;
}

/** Ordinary field practice can introduce a taught Skill. Its coached band
 * is earned exclusively from the linked work, even when other actions teach it. */
export function getOrdinarySkillPracticeCeiling(state: GameState, content: ContentIndex, skillId: string): number {
  const ceiling = getSkillPracticeCeiling(state, content, skillId);
  const tuning = resolvedPerSkillLearningConfig(content, skillId);
  // A legacy partial lesson (e.g. ceiling 30) still has a reachable
  // demonstration. Only full course admission reserves the coached band.
  return tuning && content.skills[skillId]?.intermediateCourseActionId &&
    ceiling >= rankMilestones(tuning)[1] && getSkillCompetence(state, skillId) < rankMilestones(tuning)[1]
    ? Math.min(ceiling, tuning.selfTaughtCeiling) : ceiling;
}

export function intermediateCourseSkill(content: ContentIndex, actionId: string) {
  return Object.values(content.skills).find(skill => skill.intermediateCourseActionId === actionId);
}

/** Project a completed fraction of the course onto the instructed portion of
 * the rank bar. A previous save's competence is never lowered. */
export function creditIntermediateCourse(state: GameState, content: ContentIndex, action: ActionDef, worked: number, previousWork: number): void {
  const skill = intermediateCourseSkill(content, action.id);
  const work = action.persistentWork;
  if (!skill || !work || !isSkillKnown(state, skill.id)) return;
  const tuning = resolvedPerSkillLearningConfig(content, skill.id);
  if (!tuning) return;
  const threshold = rankMilestones(tuning)[1];
  if (getSkillCeiling(state, content, skill.id) < threshold) return;
  const before = getSkillCompetence(state, skill.id);
  // Project from the learner's actual starting point over the time left.
  // Partial instruction in an older build may already have taken them past
  // the default course baseline. They should benefit from the first minute.
  const start = Math.max(tuning.selfTaughtCeiling, before);
  const after = worked >= work.goal ? threshold
    : start + (threshold - start) * ((worked - previousWork) / (work.goal - previousWork));
  if (after <= before) return;
  setSkillCompetence(state, skill.id, after);
  const key = skillLoopGainKey(skill.id);
  state.loop.worldState[key] = getSkillGainThisLoop(state, skill.id) + after - before;
}

export function setSkillCeiling(
  state: Pick<GameState, "persistent">,
  content: ContentIndex,
  skillId: string,
  value: number
): boolean {
  const learning = resolvedPerSkillLearningConfig(content, skillId);
  const competenceMax = content.balance.skillLearning.competenceMax;
  if (!learning || !Number.isFinite(competenceMax)) return false;
  if (!Number.isFinite(value) || value < learning.selfTaughtCeiling || value > competenceMax) return false;
  state.persistent.progress[skillCeilingKey(skillId)] = value;
  return true;
}

/** Monotonic instruction primitive. Valid targets can only preserve or raise the
 * resolved current ceiling; they never grant competence or create practice credit. */
export function raiseSkillCeilingAtLeast(
  state: Pick<GameState, "persistent">,
  content: ContentIndex,
  skillId: string,
  value: number
): boolean {
  const learning = resolvedPerSkillLearningConfig(content, skillId);
  const competenceMax = content.balance?.skillLearning?.competenceMax;
  if (!learning || !Number.isFinite(competenceMax)) return false;
  if (!Number.isFinite(value) || value <= 0 || value > competenceMax) return false;

  const current = getSkillCeiling(state, content, skillId);
  if (value > (content.balance.skillLearning.instructionCap ?? competenceMax)) return false;
  const next = Math.max(current, value);
  if (next === current) return true;
  return setSkillCeiling(state, content, skillId, next);
}

export function isSkillKnown(state: Pick<GameState, "persistent">, skillId: string): boolean {
  if (typeof skillId !== "string" || skillId.trim().length === 0) return false;
  return state.persistent.progress?.[skillKnownKey(skillId)] === 1;
}

export function setSkillKnown(state: Pick<GameState, "persistent">, skillId: string): boolean {
  if (typeof skillId !== "string" || skillId.trim().length === 0) return false;
  if (isSkillKnown(state, skillId)) return false;
  state.persistent.progress[skillKnownKey(skillId)] = 1;
  return true;
}

export function getSkillGainThisLoop(state: GameState, skillId: string): number {
  const value = state.loop.worldState[skillLoopGainKey(skillId)] as unknown;
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
}

/** Truthful two-decimal presentation for a real positive Skill gain. */
export function formatPositiveSkillGain(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0.00";
  return Number(value.toFixed(2)) === 0 ? "<0.01" : value.toFixed(2);
}

export function classifySkillLearningState(competence: number, ceiling: number): SkillLearningState {
  if (!Number.isFinite(ceiling) || ceiling <= 0 || competence >= ceiling) return "Self-taught limit reached";
  const remainingFraction = Math.max(0, ceiling - Math.max(0, competence)) / ceiling;
  if (remainingFraction <= 0.1) return "Near the limit of self-teaching";
  if (remainingFraction <= 0.35) return "Learning more slowly";
  return "Learning through practice";
}

/** Engine-owned projection for player-facing Skill state. React consumes this
 * instead of duplicating threshold or persistence rules. */
export function getSkillLearningSnapshot(
  state: GameState,
  content: ContentIndex,
  skillId: string
): SkillLearningSnapshot | null {
  const tuning = resolvedPerSkillLearningConfig(content, skillId);
  if (!tuning) return null;
  const competence = getSkillCompetence(state, skillId);
  const ceiling = getSkillPracticeCeiling(state, content, skillId);
  const milestones = rankMilestones(tuning);
  const rankIndex = rankIndexAt(competence, milestones);
  const rank = SKILL_RANKS[rankIndex];
  const trainingLimit = SKILL_RANKS[rankIndexAt(ceiling, milestones)];
  const bandStart = milestones[rankIndex];
  const bandEnd = milestones[rankIndex + 1];
  const nextRank = SKILL_RANKS[rankIndex + 1];
  const openBand = nextRank && (rankIndex === 0 || ceiling >= bandEnd);
  return {
    skillId,
    competence,
    ceiling,
    rank,
    trainingLimit,
    gainThisLoop: getSkillGainThisLoop(state, skillId),
    state: classifySkillLearningState(competence, ceiling),
    progress: {
      from: rank,
      to: openBand ? nextRank : undefined,
      percent: openBand ? 100 * Math.min(1, Math.max(0, (competence - bandStart) / (bandEnd - bandStart))) : 100,
      awaitingTeacher: nextRank !== undefined && (!openBand || competence >= ceiling),
    },
  };
}

/** Old drafts offered technique lessons partway through Intermediate. A saved
 * technique is evidence that the player already earned that rank. */
export function reconcileLearnedSkillRanks(state: GameState, content: ContentIndex): void {
  for (const skill of Object.values(content.skills)) {
    if (!hasSkillTechnique(state, content, skill.id) || !isSkillKnown(state, skill.id)) continue;
    const tuning = resolvedPerSkillLearningConfig(content, skill.id);
    if (!tuning) continue;
    const threshold = rankMilestones(tuning)[1];
    if (getSkillCeiling(state, content, skill.id) >= threshold && getSkillCompetence(state, skill.id) < threshold) {
      setSkillCompetence(state, skill.id, threshold);
    }
  }
}

export function hasSkillTechnique(state: GameState, content: ContentIndex, skillId: string): boolean {
  const technique = content.skills[skillId]?.intermediateTechnique;
  return !!technique && state.flags[technique.flag] === true;
}

/** Field experience earned after graduation. Previous task reps never seed it. */
export function intermediateFamiliarity(state: GameState, content: ContentIndex, skillId: string) {
  const tuning = resolvedPerSkillLearningConfig(content, skillId);
  if (!tuning || !isSkillKnown(state, skillId) ||
    getSkillCompetence(state, skillId) < rankMilestones(tuning)[1]) return null;
  const key = `skill:${skillId}:intermediateReps`;
  const limit = content.balance.mastery.task.hardCapReps;
  const raw = state.persistent.progress[key];
  const reps = Number.isFinite(raw) ? Math.min(limit, Math.max(0, raw)) : 0;
  return { key, limit, reps, speed: 1 + reps / limit };
}

export function creditIntermediateUse(state: GameState, content: ContentIndex, skillId: string, fraction: number): void {
  const record = intermediateFamiliarity(state, content, skillId);
  if (!record || !Number.isFinite(fraction) || fraction <= 0) return;
  state.persistent.progress[record.key] = Math.min(record.limit, record.reps + fraction);
}

export function methodSkillTechniques(state: GameState, content: ContentIndex, method: ActionMethod, activitySkillId: string | null) {
  return Object.values(content.skills).flatMap(skill => {
    const technique = skill.intermediateTechnique;
    if (!technique || !hasSkillTechnique(state, content, skill.id)) return [];
    if (technique.speed?.methodIds.includes(method.id)) return [{ name: technique.name, multiplier: technique.speed.multiplier }];
    return skill.id === activitySkillId ? [{ name: technique.name, multiplier: 2 }] : [];
  });
}

function competenceSpeed(
  state: Pick<GameState, "persistent">,
  content: ContentIndex,
  skillId: string
): number {
  const tuning = resolvedPerSkillLearningConfig(content, skillId);
  if (!tuning) return 1;
  const cfg = content.balance.skillLearning;
  if (!Number.isFinite(cfg.performancePerCompetence) || cfg.performancePerCompetence < 0 ||
      !Number.isFinite(cfg.performanceMaxSpeed) || cfg.performanceMaxSpeed < 1) return 1;
  // Normalize shorter curricula (e.g. Mycology) to the same complete band.
  const fraction = Math.min(1, getSkillCompetence(state, skillId) / rankMilestones(tuning)[1]);
  return Math.min(cfg.performanceMaxSpeed, 1 + cfg.performancePerCompetence * 50 * fraction);
}

export function learnedSkillSpeed(state: GameState, content: ContentIndex, skillId: string): number {
  return isSkillKnown(state, skillId) ? competenceSpeed(state, content, skillId) : 1;
}

export function skillPerformanceSpeed(
  state: Pick<GameState, "persistent">,
  content: ContentIndex,
  method: ActionMethod
): number {
  const relationship = method.skillRelationship;
  return relationship?.performance === "time"
    ? competenceSpeed(state, content, relationship.skillId)
    : 1;
}

export function fixedSkillChallengeRelevance(
  profile: FixedCapabilitySkillChallengeProfile,
  capability: FixedChallengeCapability
): number {
  const values = [
    profile.fullRelevanceAtOrBelow,
    profile.zeroRelevanceAtOrAbove,
    profile.exactMasteryWeight,
    profile.broadMasteryWeight,
    capability.competence,
    capability.exactTaskReps,
    capability.exactHardCapReps,
    capability.broadGroupSpeed,
    capability.broadGroupMaxSpeed,
  ];
  if (values.some((value) => !Number.isFinite(value))) return 0;
  if (
    profile.fullRelevanceAtOrBelow < 0 ||
    profile.zeroRelevanceAtOrAbove < 0 ||
    profile.zeroRelevanceAtOrAbove <= profile.fullRelevanceAtOrBelow ||
    profile.exactMasteryWeight < 0 ||
    profile.broadMasteryWeight < 0 ||
    capability.exactHardCapReps <= 0
  ) return 0;

  const skill = Math.min(100, Math.max(0, capability.competence));
  const exact = Math.min(1, Math.max(0, capability.exactTaskReps / capability.exactHardCapReps));
  const groupDenominator = capability.broadGroupMaxSpeed - 1;
  const broad = groupDenominator > 0
    ? Math.min(1, Math.max(0, (capability.broadGroupSpeed - 1) / groupDenominator))
    : 0;
  const power = skill + profile.exactMasteryWeight * exact + profile.broadMasteryWeight * broad;

  if (power <= profile.fullRelevanceAtOrBelow) return 1;
  if (power >= profile.zeroRelevanceAtOrAbove) return 0;
  return Math.min(
    1,
    Math.max(
      0,
      (profile.zeroRelevanceAtOrAbove - power) /
        (profile.zeroRelevanceAtOrAbove - profile.fullRelevanceAtOrBelow)
    )
  );
}

export function applySkillPractice(
  state: GameState,
  content: ContentIndex,
  method: ActionMethod,
  livedLoopSec: number,
  relevance: number,
  deliberateTraining = false
): SkillLearningResult | null {
  const relationship = method.skillRelationship;
  const practice = relationship?.practice;
  const skill = relationship && hasOwn(content.skills, relationship.skillId)
    ? content.skills[relationship.skillId]
    : undefined;
  if (!relationship || !practice || !skill) return null;

  const learning = resolvedPerSkillLearningConfig(content, skill.id);
  if (!learning) return null;
  const before = getSkillCompetence(state, skill.id);
  const ceiling = getOrdinarySkillPracticeCeiling(state, content, skill.id);
  const stateLabel = classifySkillLearningState(before, ceiling);
  const safeRelevance = Number.isFinite(relevance) ? Math.min(1, Math.max(0, relevance)) : 0;
  const quality = practice.quality;

  if (before >= ceiling) {
    return { skillId: skill.id, before, after: before, gain: 0, ceiling, relevance: safeRelevance, state: stateLabel, reason: "selfTaughtLimit" };
  }
  if (safeRelevance <= 0) {
    return { skillId: skill.id, before, after: before, gain: 0, ceiling, relevance: 0, state: stateLabel, reason: "challengeIrrelevant" };
  }
  if (
    !Number.isFinite(quality) || quality <= 0 ||
    !Number.isFinite(livedLoopSec) || livedLoopSec <= 0
  ) {
    return { skillId: skill.id, before, after: before, gain: 0, ceiling, relevance: safeRelevance, state: stateLabel, reason: "notPractice" };
  }

  const practiceGain = learning.baseRatePerEffectiveHour * safeRelevance * quality * livedLoopSec / 3600;
  // Instruction gives the learner a routine they can finish in finite time.
  // Unassisted practice still slows as it approaches its plateau.
  const candidate = deliberateTraining || ceiling > learning.selfTaughtCeiling
    ? before + practiceGain
    : ceiling - (ceiling - before) * Math.exp(-practiceGain / ceiling);
  const clamped = Math.min(ceiling, Math.max(before, candidate));
  const after = ceiling - clamped <= learning.plateauSnap ? ceiling : clamped;
  const gain = Math.max(0, after - before);
  if (gain > 0) {
    setSkillCompetence(state, skill.id, after);
    const loopKey = skillLoopGainKey(skill.id);
    const previousLoopGain = Number(state.loop.worldState[loopKey] ?? 0);
    state.loop.worldState[loopKey] = (Number.isFinite(previousLoopGain) ? Math.max(0, previousLoopGain) : 0) + gain;
  }
  return {
    skillId: skill.id,
    before,
    after,
    gain,
    ceiling,
    relevance: safeRelevance,
    state: classifySkillLearningState(after, ceiling),
    reason: gain > 0 ? "learned" : "notPractice",
  };
}

/** Repair only keys owned by the Skill namespace; other generic progress keeps its existing meaning. */
export function repairSkillProgress(progress: Record<string, number>): void {
  for (const key of Object.keys(progress)) {
    if (!key.startsWith(SKILL_PREFIX)) continue;
    const value = progress[key] as unknown;
    if (key.endsWith(":intermediateReps")) {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) delete progress[key];
      continue;
    }
    if (key.endsWith(SKILL_COMPETENCE_SUFFIX)) {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) delete progress[key];
      continue;
    }
    if (key.endsWith(SKILL_CEILING_SUFFIX)) {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) delete progress[key];
      continue;
    }
    if (key.endsWith(SKILL_KNOWN_SUFFIX)) {
      if (value !== 1) delete progress[key];
    }
  }
}

/** Backward-compatible name retained for Slice-4 callers/tests. */
export const repairSkillCompetenceProgress = repairSkillProgress;

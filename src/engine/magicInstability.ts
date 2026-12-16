import type { ActionMethod, ContentIndex } from "../model/content";
import type { GameState, SchoolId } from "../model/types";
import { creditIntermediateUse, hasSkillTechnique, intermediateFamiliarity, getSkillPracticeCeiling, getSkillCompetence, isSkillKnown, learnedSkillSpeed, setSkillCompetence, setSkillKnown, skillLoopGainKey } from "./skills";

export const MAGIC_SENSE_SKILL = "magic_sense";
export const PRACTICED_MAGIC_SENSE = 10;
export const PRACTICE_EXERCISE_SEC = 15 * 60;
const INSTABILITY = "engine:magicInstability";
const FATAL_WORKINGS = "magicSense:fatalWorkings";
const CRITICAL = 100;

export type MagicInstabilityCue = "tingling" | "lingering" | "steady" | "strained" | "critical";

function instability(state: GameState): number {
  const n = state.loop.worldState[INSTABILITY];
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 0 && n <= CRITICAL ? n : 0;
}

function practiceTimeKey(school: SchoolId): string {
  return `engine:magicPracticeTime:${school}`;
}

function magicPracticeWorkLeft(state: GameState, school: SchoolId): number {
  const progress = state.loop.worldState[practiceTimeKey(school)];
  const lived = typeof progress === "number" && Number.isFinite(progress) &&
    progress >= 0 && progress < PRACTICE_EXERCISE_SEC - 1e-6 ? progress : 0;
  return PRACTICE_EXERCISE_SEC - lived;
}

function studySpeed(state: GameState, content: ContentIndex): number {
  return learnedSkillSpeed(state, content, MAGIC_SENSE_SKILL)
    * (intermediateFamiliarity(state, content, MAGIC_SENSE_SKILL)?.speed ?? 1)
    * (hasSkillTechnique(state, content, MAGIC_SENSE_SKILL) ? 2 : 1);
}

export function magicPracticeTimeLeft(state: GameState, content: ContentIndex, school: SchoolId): number {
  return magicPracticeWorkLeft(state, school) / studySpeed(state, content);
}

export function clearMagicPractice(state: GameState, school: SchoolId): void {
  delete state.loop.worldState[practiceTimeKey(school)];
}

/** An interrupted exercise can be resumed in the same body. No XP is
 * settled until the full working releases, when its strain comes due. */
export function advanceMagicPractice(state: GameState, content: ContentIndex, school: SchoolId, seconds: number): boolean {
  const left = magicPracticeWorkLeft(state, school) - seconds * studySpeed(state, content);
  if (left <= 1e-6) {
    creditIntermediateUse(state, content, MAGIC_SENSE_SKILL, 1);
    clearMagicPractice(state, school);
    return true;
  }
  state.loop.worldState[practiceTimeKey(school)] = PRACTICE_EXERCISE_SEC - left;
  return false;
}

export function magicPracticeStrain(state: GameState, school: SchoolId): number {
  const aptitude = state.persistent.aptitude[school]?.level ?? 0;
  const control = Number.isFinite(aptitude) ? Math.min(12, Math.max(0, Math.floor(aptitude)) * 3) : 0;
  const practicedSense = getSkillCompetence(state, MAGIC_SENSE_SKILL) >= PRACTICED_MAGIC_SENSE;
  return 30 - control - (practicedSense ? 6 : 0);
}

/** This projection does not reveal the physical value or exact margin. */
export function magicInstabilityCue(state: GameState): MagicInstabilityCue | null {
  const n = instability(state);
  if (!isSkillKnown(state, MAGIC_SENSE_SKILL)) {
    return n >= 45 ? "lingering" : n > 0 ? "tingling" : null;
  }
  const practiced = getSkillCompetence(state, MAGIC_SENSE_SKILL) >= PRACTICED_MAGIC_SENSE;
  if (n >= 80) return practiced ? "critical" : "strained";
  return n >= (practiced ? 25 : 45) ? "strained" : "steady";
}

export function validMagicInstabilityDelta(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n) && n !== 0 && Math.abs(n) <= CRITICAL;
}

/** Extract at most one validated completion declaration. Invalid overrides
 * cannot multiply strain or grant Magic Sense. */
export function magicInstabilityDelta(method: ActionMethod): number | null {
  const declarations = (method.grants ?? []).filter(g => g.type === "magicInstability");
  if (declarations.length !== 1 || !validMagicInstabilityDelta(declarations[0].delta)) return null;
  return declarations[0].delta;
}

/** Resolve only at successful time settlement, before simultaneous completion rewards. */
export function applyMagicInstability(state: GameState, delta: number): boolean {
  if (state.loop.ended || !validMagicInstabilityDelta(delta)) return false;
  const next = Math.max(0, Math.min(CRITICAL, instability(state) + delta));
  state.loop.worldState[INSTABILITY] = next;
  return next >= CRITICAL;
}

function improveSense(state: GameState, content: ContentIndex, target: number): boolean {
  const before = getSkillCompetence(state, MAGIC_SENSE_SKILL);
  const ceiling = getSkillPracticeCeiling(state, content, MAGIC_SENSE_SKILL);
  if (ceiling <= 0) return false;
  const after = Math.max(before, Math.min(ceiling, target));
  if (after > before) {
    setSkillCompetence(state, MAGIC_SENSE_SKILL, after);
    const key = skillLoopGainKey(MAGIC_SENSE_SKILL);
    const prior = state.loop.worldState[key];
    state.loop.worldState[key] = (typeof prior === "number" && Number.isFinite(prior) && prior >= 0 ? prior : 0) + after - before;
  }
  return after > before;
}

export function teachMagicSense(state: GameState, content: ContentIndex): boolean {
  if (!Object.prototype.hasOwnProperty.call(content.skills, MAGIC_SENSE_SKILL) || state.loop.ended) return false;
  const improved = improveSense(state, content, PRACTICED_MAGIC_SENSE);
  const recognized = setSkillKnown(state, MAGIC_SENSE_SKILL);
  return recognized || improved;
}

/** The same terminal event can resolve only once. Progress is sparse, lives
 * in the existing save format and cannot be earned by ordinary deaths. */
export function rememberFatalWorking(state: GameState, content: ContentIndex) {
  const previous = state.persistent.progress[FATAL_WORKINGS];
  const deaths = (typeof previous === "number" && Number.isSafeInteger(previous) && previous >= 0
    ? Math.min(previous, 100) : 0) + 1;
  state.persistent.progress[FATAL_WORKINGS] = Math.min(deaths, 100);
  const before = getSkillCompetence(state, MAGIC_SENSE_SKILL);
  // Each fatal working initially teaches two points; after six lessons each
  // adds one. The usual self-taught ceiling still applies.
  const improved = improveSense(state, content, before + (deaths <= 6 ? 2 : 1));
  const recognized = deaths >= 3 && Object.prototype.hasOwnProperty.call(content.skills, MAGIC_SENSE_SKILL) &&
    setSkillKnown(state, MAGIC_SENSE_SKILL);
  return { first: deaths === 1, recognized, improved };
}

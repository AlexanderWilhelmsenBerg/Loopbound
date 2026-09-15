import type { GameState } from "../model/types";

const SKILL_COMPETENCE_PREFIX = "skill:";
const SKILL_COMPETENCE_SUFFIX = ":competence";

/** Authoritative persistent-progress key for one mundane Skill competence value. */
export function skillCompetenceKey(skillId: string): string {
  return `${SKILL_COMPETENCE_PREFIX}${skillId}${SKILL_COMPETENCE_SUFFIX}`;
}

/** Skill competence is persistent, sparse, non-negative and finite. Malformed values fail closed. */
export function getSkillCompetence(state: Pick<GameState, "persistent">, skillId: string): number {
  if (typeof skillId !== "string" || skillId.trim().length === 0) return 0;
  const value = state.persistent.progress?.[skillCompetenceKey(skillId)] as unknown;
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

/** Repair only keys owned by the Skill namespace; other generic progress keeps its existing meaning. */
export function repairSkillCompetenceProgress(progress: Record<string, number>): void {
  for (const key of Object.keys(progress)) {
    if (!key.startsWith(SKILL_COMPETENCE_PREFIX) || !key.endsWith(SKILL_COMPETENCE_SUFFIX)) continue;
    const value = progress[key] as unknown;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) delete progress[key];
  }
}

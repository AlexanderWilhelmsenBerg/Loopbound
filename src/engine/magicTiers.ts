import type { ActionMethod, ContentIndex } from "../model/content";
import type { GameState, SchoolId } from "../model/types";
import { conditionMet } from "./conditions";

/** A formula permits practice. Only finished Aptitude levels count as mastery. */
function canRead(state: GameState, school: SchoolId, tier: number): boolean {
  return tier === 1 || (state.persistent.aptitude[school]?.level ?? 0) >= tier - 1;
}

/** Covers direct grants and event effects, including lessons added in the editor. */
export function canSetKnowledgeFlag(state: GameState, content: ContentIndex, flag: string): boolean {
  for (const school of Object.values(content.schools)) {
    const form = school.tiers.find(tier => tier.knowledgeFlag === flag);
    if (form) return canRead(state, school.id, form.tier);
  }
  return true;
}

/** Earlier builds could save a future formula. Keep earned levels, XP and
 * observations, but don't let the next level automatically activate it. */
export function reconcileMagicForms(state: GameState, content: ContentIndex, school: SchoolId): void {
  for (const { tier, knowledgeFlag } of content.schools[school].tiers) {
    if (knowledgeFlag && state.flags[knowledgeFlag] && !canRead(state, school, tier)) {
      delete state.flags[knowledgeFlag];
    }
  }
}

/** An imported task may have paid its costs in a previous build. Recheck
 * mastery alone, never require the spent supplies a second time. */
export function meetsStudyPrerequisites(state: GameState, content: ContentIndex, method: ActionMethod): boolean {
  // Only lesson discovery is durable. Rechecking ordinary action eligibility
  // here could interrupt a chamber investigation when the ritual locks.
  if (method.discoveredIf?.some(c => c.type === "aptitudeAtLeast" && !conditionMet(state, content, c))) return false;
  return !method.grants?.some(grant => grant.type === "setFlag" && grant.value &&
    !canSetKnowledgeFlag(state, content, grant.flag));
}

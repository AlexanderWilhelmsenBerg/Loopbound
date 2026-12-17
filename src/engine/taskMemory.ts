import { rememberedTaskEvidence, recordCompletedAction } from "../content/rememberedTasks";
import type { ActionDef, ContentIndex } from "../model/content";
import type { GameState } from "../model/types";
import { conditionMet } from "./conditions";
import { persistentWorkRemaining, validActionPersistentWork } from "./modifiers";
import { getSkillCeiling } from "./skills";

export function isRetainedTask(action: ActionDef): boolean {
  return validActionPersistentWork(action) || recordCompletedAction.has(action.id) ||
    Object.prototype.hasOwnProperty.call(rememberedTaskEvidence, action.id);
}

/** Read the same ledger and witnessed outcomes that survive a loop. Merely
 * leaving a location or closing a physical window cannot complete a task. */
export function taskRemembered(state: GameState, content: ContentIndex, action: ActionDef): boolean {
  if (action.persistentWork && validActionPersistentWork(action)) {
    return persistentWorkRemaining(state, action.persistentWork) === 0;
  }
  const recorded = recordCompletedAction.has(action.id);
  if (recorded && state.persistent.progress[`completedTask:${action.id}`] !== 1) return false;
  const evidence = rememberedTaskEvidence[action.id];
  if (!evidence) return recorded;
  return Array.isArray(evidence) && evidence.every((fact) => fact.type === "skillCeilingAtLeast"
    ? getSkillCeiling(state, content, fact.skillId) >= fact.value
    : conditionMet(state, content, fact));
}

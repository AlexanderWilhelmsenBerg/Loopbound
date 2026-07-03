import type { Condition } from "../model/content";
import type { GameState } from "../model/types";

/** Generic condition evaluator shared by events, dialogue choices, action
 *  requirements, region unlocks and method requirements. */
export function conditionMet(state: GameState, c: Condition): boolean {
  switch (c.type) {
    case "flag":
      return (state.flags[c.flag] ?? false) === c.equals;
    case "loopFlag":
      return (state.loop.worldState[c.flag] ?? false) === c.equals;
    case "aptitudeAtLeast":
      return (state.persistent.aptitude[c.school]?.level ?? 0) >= c.level;
    case "aptitudeBelow":
      return (state.persistent.aptitude[c.school]?.level ?? 0) < c.level;
    case "journalTopic":
      return state.persistent.journal.topics.includes(c.topicId);
    case "loopNumberAtLeast":
      return state.loop.loopNumber >= c.loop;
    case "resourceAtLeast": {
      const r = state.loop.resources[c.resourceId];
      return !!r && r.gte(c.amount);
    }
    case "muscleMemoryUpgrade":
      return (state.persistent.muscleMemory.upgrades[c.upgradeId] ?? 0) >= c.level;
    case "journalTopicCountAtLeast":
      return (
        state.persistent.journal.topics.filter((t) => t.startsWith(c.prefix)).length >= c.count
      );
    default:
      return false;
  }
}

export function allConditionsMet(state: GameState, cs?: Condition[]): boolean {
  if (!cs || cs.length === 0) return true;
  return cs.every((c) => conditionMet(state, c));
}

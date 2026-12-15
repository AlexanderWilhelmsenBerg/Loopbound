import { SKILL_RANKS, type Condition, type ContentIndex } from "../model/content";
import type { GameState } from "../model/types";
import {
  getSkillCeiling,
  getSkillCompetence,
  getSkillLearningSnapshot,
  isSkillKnown,
} from "./skills";

function hasOwn(record: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function validSkillReference(content: ContentIndex, skillId: unknown): skillId is string {
  return (
    typeof skillId === "string" &&
    skillId.trim().length > 0 &&
    hasOwn(content.skills, skillId)
  );
}

/** Generic condition evaluator shared by events, dialogue choices, action
 * requirements, region unlocks and method requirements. Content is part of the
 * evaluation context because some predicates depend on authored Skill tuning. */
export function conditionMet(state: GameState, content: ContentIndex, c: Condition): boolean {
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
      if (!state.persistent.journal.topics.includes(c.topicId)) return false;
      if (c.fromEarlierLoop === undefined || c.fromEarlierLoop === false) return true;
      return c.fromEarlierLoop === true && state.loop.loopNumber > 1 &&
        Array.isArray(state.loop.journalGainedThisLoop) && !state.loop.journalGainedThisLoop.includes(c.topicId);
    case "loopNumberAtLeast":
      return state.loop.loopNumber >= c.loop;
    case "resourceAtLeast": {
      const r = state.loop.resources[c.resourceId];
      return !!r && r.gte(c.amount);
    }
    case "skillAtLeast":
      return (
        typeof c.skillId === "string" &&
        c.skillId.trim().length > 0 &&
        typeof c.competence === "number" &&
        Number.isFinite(c.competence) &&
        c.competence > 0 &&
        getSkillCompetence(state, c.skillId) >= c.competence
      );
    case "skillKnown":
      return validSkillReference(content, c.skillId) && isSkillKnown(state, c.skillId);
    case "skillRankAtLeast":
    case "skillRankBelow": {
      const minimum = SKILL_RANKS.indexOf(c.rank);
      const skill = validSkillReference(content, c.skillId) && getSkillLearningSnapshot(state, content, c.skillId);
      if (minimum < 0 || !skill) return false;
      const earned = isSkillKnown(state, c.skillId)
        ? Math.min(SKILL_RANKS.indexOf(skill.rank), SKILL_RANKS.indexOf(skill.trainingLimit)) : 0;
      return c.type === "skillRankAtLeast" ? earned >= minimum : earned < minimum;
    }
    case "skillCeilingBelow":
    case "skillCeilingAtLeast": {
      if (!validSkillReference(content, c.skillId)) return false;
      const competenceMax = content.balance?.skillLearning?.competenceMax;
      if (
        typeof c.value !== "number" ||
        !Number.isFinite(c.value) ||
        c.value <= 0 ||
        !Number.isFinite(competenceMax) ||
        c.value > competenceMax
      ) {
        return false;
      }
      if (!getSkillLearningSnapshot(state, content, c.skillId)) return false;
      const ceiling = getSkillCeiling(state, content, c.skillId);
      return c.type === "skillCeilingBelow" ? ceiling < c.value : ceiling >= c.value;
    }
    case "skillAtCurrentCeiling": {
      if (!validSkillReference(content, c.skillId)) return false;
      const snapshot = getSkillLearningSnapshot(state, content, c.skillId);
      if (!snapshot) return false;
      return getSkillCompetence(state, c.skillId) >= snapshot.ceiling;
    }
    case "healthBelow":
      return (
        typeof c.value === "number" &&
        Number.isFinite(c.value) &&
        c.value >= 0 &&
        c.value <= 100 &&
        state.loop.health < c.value
      );
    case "needAbove":
      return (
        (c.need === "hydration" || c.need === "satiety") &&
        typeof c.value === "number" &&
        Number.isFinite(c.value) &&
        c.value >= 0 &&
        c.value <= 100 &&
        state.loop[c.need] > c.value
      );
    case "journalTopicCountAtLeast":
      return (
        state.persistent.journal.topics.filter((t) => t.startsWith(c.prefix)).length >= c.count
      );
    case "loopState": {
      const machine = content.loopStateMachines[c.machineId];
      return !!machine && machine.states.includes(c.state) && state.loop.worldState[c.machineId] === c.state;
    }
    case "loreKnown":
      return !!content.loreFragments[c.loreId] && state.persistent.lore.includes(c.loreId);
    case "region":
      return state.loop.currentRegionId === c.regionId;
    default:
      return false;
  }
}

export function allConditionsMet(
  state: GameState,
  content: ContentIndex,
  cs?: Condition[]
): boolean {
  if (!cs || cs.length === 0) return true;
  return cs.every((c) => conditionMet(state, content, c));
}

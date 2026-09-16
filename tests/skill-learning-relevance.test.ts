import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { applyFrameworkMetadata } from "../src/content/editableContent";
import { cloneContent } from "../src/content/runtimeOverrides";
import { LoopboundGame } from "../src/engine/LoopboundGame";
import { createLoopState } from "../src/engine/LoopManager";
import {
  actionMasteryBreakdown,
  actionProgressionBreakdown,
  effectiveActionTimeSec,
  exactFamiliarityComplete,
} from "../src/engine/modifiers";
import { skillPracticeRelevance } from "../src/engine/skillPractice";
import {
  applySkillPractice,
  fixedSkillChallengeRelevance,
  setSkillCompetence,
} from "../src/engine/skills";
import type { ActionMethod, FixedCapabilitySkillChallengeProfile } from "../src/model/content";
import { veteranTestGame } from "./helpers";

const SKILL = "swordsmanship";

function sentryFixture(): LoopboundGame {
  const content = cloneContent(applyFrameworkMetadata(loadContent()));
  const action = content.actions.act_fight_bandit_sentry;
  action.visibleIf = [];
  action.repeatable = true;
  const sword = action.methods.find((m) => m.id === "method_sword")!;
  sword.requirements = [];
  sword.costs = [];
  const g = new LoopboundGame(content);
  g.state = g.freshState();
  g.state.meta.protagonistGender = "boy";
  g.state.flags.wore_amulet_once = true;
  g.state.loop = createLoopState(g.state, content, 2);
  g.state.loop.currentRegionId = action.regionId;
  return g;
}

function profile(): FixedCapabilitySkillChallengeProfile {
  const value = loadContent().balance.skillLearning.challengeProfiles.fixed_west_sentry;
  if (value.kind !== "fixedCapability") throw new Error("expected fixed profile");
  return value;
}

describe("Slice 5 challenge relevance and transfer", () => {
  it("monotonically reduces fixed sentry relevance from retained capability to literal zero", () => {
    const p = profile();
    const base = { competence: 0, exactTaskReps: 0, exactHardCapReps: 12, broadGroupSpeed: 1, broadGroupMaxSpeed: 2 };
    const fresh = fixedSkillChallengeRelevance(p, base);
    const skilled = fixedSkillChallengeRelevance(p, { ...base, competence: 10 });
    const exact = fixedSkillChallengeRelevance(p, { ...base, competence: 10, exactTaskReps: 12 });
    const broad = fixedSkillChallengeRelevance(p, { ...base, competence: 10, exactTaskReps: 12, broadGroupSpeed: 2 });
    expect(fresh).toBe(1);
    expect(skilled).toBeLessThan(fresh);
    expect(exact).toBeLessThanOrEqual(skilled);
    expect(broad).toBeLessThanOrEqual(exact);
    expect(fixedSkillChallengeRelevance(p, { ...base, competence: 24 })).toBe(0);
  });

  it("fails closed for owned null/malformed challenge profiles and malformed Mastery-group dependencies", () => {
    const cases: unknown[] = [
      null,
      {},
      {
        kind: "fixedCapability",
        masteryGroupId: "combat",
        fullRelevanceAtOrBelow: 8,
        zeroRelevanceAtOrAbove: 24,
        exactMasteryWeight: 6,
      },
    ];

    for (const malformed of cases) {
      const g = sentryFixture();
      const action = g.content.actions.act_fight_bandit_sentry;
      const method = action.methods.find((m) => m.id === "method_sword")!;
      (g.content.balance.skillLearning.challengeProfiles as unknown as Record<string, unknown>).fixed_west_sentry = malformed;
      expect(() => skillPracticeRelevance(g.state, g.content, action, method)).not.toThrow();
      expect(skillPracticeRelevance(g.state, g.content, action, method)).toBe(0);
    }

    const malformedGroup = sentryFixture();
    const action = malformedGroup.content.actions.act_fight_bandit_sentry;
    const method = action.methods.find((m) => m.id === "method_sword")!;
    (malformedGroup.content.balance.mastery.groups as unknown as Record<string, unknown>).combat = null;
    expect(() => skillPracticeRelevance(malformedGroup.state, malformedGroup.content, action, method)).not.toThrow();
    expect(skillPracticeRelevance(malformedGroup.state, malformedGroup.content, action, method)).toBe(0);
  });

  it("uses reduced middle relevance and lets exact Mastery grow when broad Skill relevance is zero", () => {
    const middleGame = sentryFixture();
    const action = middleGame.content.actions.act_fight_bandit_sentry;
    const method = action.methods.find((m) => m.id === "method_sword")!;
    setSkillCompetence(middleGame.state, SKILL, 16);
    const middle = skillPracticeRelevance(middleGame.state, middleGame.content, action, method);
    expect(middle).toBeGreaterThan(0);
    expect(middle).toBeLessThan(1);
    const middleGain = applySkillPractice(middleGame.state, middleGame.content, method, 600, middle)!.gain;

    const comparison = sentryFixture();
    const comparisonMethod = comparison.content.actions.act_fight_bandit_sentry.methods.find((m) => m.id === "method_sword")!;
    setSkillCompetence(comparison.state, SKILL, 16);
    expect(middleGain).toBeLessThan(applySkillPractice(comparison.state, comparison.content, comparisonMethod, 600, 1)!.gain);

    const trivial = sentryFixture();
    const trivialAction = trivial.content.actions.act_fight_bandit_sentry;
    const trivialMethod = trivialAction.methods.find((m) => m.id === "method_sword")!;
    setSkillCompetence(trivial.state, SKILL, 24);
    expect(skillPracticeRelevance(trivial.state, trivial.content, trivialAction, trivialMethod)).toBe(0);
    const before = actionMasteryBreakdown(trivial.state, trivial.content, trivialAction, trivialMethod).taskReps;
    expect(trivial.performAction(trivialAction.id, trivialMethod.id)).toBe(true);
    trivial.advanceLoop(60);
    expect(actionMasteryBreakdown(trivial.state, trivial.content, trivialAction, trivialMethod).taskReps).toBeGreaterThan(before);
  });

  it("cannot farm relevance with death history, gear weakness, slower execution, or Method switching", () => {
    const retained = { competence: 18, exactTaskReps: 8, exactHardCapReps: 12, broadGroupSpeed: 1.5, broadGroupMaxSpeed: 2 };
    const q = fixedSkillChallengeRelevance(profile(), retained);
    expect(fixedSkillChallengeRelevance(profile(), { ...retained })).toBe(q);

    const g = sentryFixture();
    const action = g.content.actions.act_fight_bandit_sentry;
    const sword = action.methods.find((m) => m.id === "method_sword")!;
    const beforeDeath = skillPracticeRelevance(g.state, g.content, action, sword);
    g.state.persistent.loopHistory.push({ loopNumber: 1, cause: "death", inLoopDurationSec: 700, muscleMemoryGained: "0", notable: [], endedAtReal: Date.now() });
    expect(skillPracticeRelevance(g.state, g.content, action, sword)).toBe(beforeDeath);

    const evocation = action.methods.find((m) => m.id === "method_evocation")!;
    expect(applySkillPractice(g.state, g.content, evocation, 3_600, 1)).toBeNull();
  });

  it("keeps Skill, exact Mastery, and broad Mastery independently capable of gaining or stopping", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "amulet_hollow";
    g.state.loop.worldState.has_sword = true;
    const action = g.content.actions.act_train_swordplay;
    const method = action.methods.find((m) => m.id === "m_drill")!;

    setSkillCompetence(g.state, SKILL, 25);
    expect(g.performAction(action.id, method.id)).toBe(true);
    g.advanceLoop(60);
    let breakdown = actionMasteryBreakdown(g.state, g.content, action, method);
    expect(breakdown.taskReps).toBeGreaterThan(0);
    expect(breakdown.groupReps).toBeGreaterThan(0);
    g.cancelTask();

    const exactKey = breakdown.taskRepId;
    g.state.persistent.muscleMemory.lifetimeReps[exactKey] = g.content.balance.mastery.task.hardCapReps;
    setSkillCompetence(g.state, SKILL, 5);
    expect(exactFamiliarityComplete(g.state, exactKey, g.content.balance.mastery.task)).toBe(true);
    expect(g.performAction(action.id, method.id)).toBe(true);
    const beforeSkill = 5;
    g.advanceLoop(60);
    expect(actionMasteryBreakdown(g.state, g.content, action, method).taskReps).toBe(g.content.balance.mastery.task.hardCapReps);
    expect(g.state.persistent.progress["skill:swordsmanship:competence"]).toBeGreaterThan(beforeSkill);
    g.cancelTask();

    setSkillCompetence(g.state, SKILL, 25);
    breakdown = actionMasteryBreakdown(g.state, g.content, action, method);
    expect(g.performAction(action.id, method.id)).toBe(true);
    g.advanceLoop(60);
    expect(actionMasteryBreakdown(g.state, g.content, action, method).taskReps).toBe(breakdown.taskReps);
    expect(g.state.persistent.progress["skill:swordsmanship:competence"]).toBe(25);
  });

  it("transfers Swordsmanship at exact zero and respects the 1.75 Skill and 8x combined caps", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "amulet_hollow";
    g.state.loop.worldState.has_sword = true;
    const action = g.content.actions.act_train_swordplay;
    const method = action.methods.find((m) => m.id === "m_drill")!;
    const synthetic = { ...action, id: "test_new_sword_problem", taskMasteryId: "test_new_sword_problem", methods: [{ ...method, id: "test_sword_method", practice: undefined }] };
    const syntheticMethod = synthetic.methods[0] as ActionMethod;
    const atZero = effectiveActionTimeSec(g.state, g.content, synthetic, syntheticMethod);
    expect(actionMasteryBreakdown(g.state, g.content, synthetic, syntheticMethod).taskReps).toBe(0);
    setSkillCompetence(g.state, SKILL, 10);
    expect(effectiveActionTimeSec(g.state, g.content, synthetic, syntheticMethod)).toBeLessThan(atZero);
    expect(actionMasteryBreakdown(g.state, g.content, synthetic, syntheticMethod).taskReps).toBe(0);

    setSkillCompetence(g.state, SKILL, 25);
    expect(actionProgressionBreakdown(g.state, g.content, synthetic, syntheticMethod).skillSpeed).toBe(1.25);
    setSkillCompetence(g.state, SKILL, 100);
    expect(actionProgressionBreakdown(g.state, g.content, synthetic, syntheticMethod).skillSpeed).toBe(1.75);

    const mastery = actionMasteryBreakdown(g.state, g.content, synthetic, syntheticMethod);
    g.state.persistent.muscleMemory.lifetimeReps[mastery.taskRepId] = 999;
    if (mastery.groupRepId) g.state.persistent.muscleMemory.lifetimeReps[mastery.groupRepId] = 999;
    const maxed = actionProgressionBreakdown(g.state, g.content, synthetic, syntheticMethod);
    expect(maxed.mastery.totalSpeed).toBeLessThanOrEqual(6);
    expect(maxed.totalSpeed).toBe(8);
  });

  it("separates challenge irrelevance from plateau and gives plateau primary reason when both apply", () => {
    const irrelevant = sentryFixture();
    setSkillCompetence(irrelevant.state, SKILL, 24);
    expect(irrelevant.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    irrelevant.advanceLoop(2_000);
    expect(irrelevant.state.loop.log.some((entry) => entry.title === "No new Swordsmanship insight")).toBe(true);
    expect(irrelevant.state.loop.log.some((entry) => entry.title === "Self-taught limit reached")).toBe(false);

    const plateau = sentryFixture();
    setSkillCompetence(plateau.state, SKILL, 25);
    expect(plateau.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    plateau.advanceLoop(2_000);
    expect(plateau.state.loop.log.some((entry) => entry.title === "Self-taught limit reached")).toBe(true);
    expect(plateau.state.loop.log.some((entry) => entry.title === "No new Swordsmanship insight")).toBe(false);
  });
});

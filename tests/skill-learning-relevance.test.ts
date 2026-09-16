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
import { creditSkillPractice, skillPracticeRelevance } from "../src/engine/skillPractice";
import {
  applySkillPractice,
  fixedSkillChallengeRelevance,
  getSkillCompetence,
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
      const before = getSkillCompetence(g.state, SKILL);
      let credited: ReturnType<typeof creditSkillPractice> | undefined;
      expect(() => { credited = creditSkillPractice(g.state, g.content, action, method, 600); }).not.toThrow();
      expect(credited?.gain ?? 0).toBe(0);
      expect(getSkillCompetence(g.state, SKILL)).toBe(before);
    }

    const malformedGroup = sentryFixture();
    const action = malformedGroup.content.actions.act_fight_bandit_sentry;
    const method = action.methods.find((m) => m.id === "method_sword")!;
    (malformedGroup.content.balance.mastery.groups as unknown as Record<string, unknown>).combat = null;
    expect(() => skillPracticeRelevance(malformedGroup.state, malformedGroup.content, action, method)).not.toThrow();
    expect(skillPracticeRelevance(malformedGroup.state, malformedGroup.content, action, method)).toBe(0);
    const before = getSkillCompetence(malformedGroup.state, SKILL);
    let credited: ReturnType<typeof creditSkillPractice> | undefined;
    expect(() => { credited = creditSkillPractice(malformedGroup.state, malformedGroup.content, action, method, 600); }).not.toThrow();
    expect(credited?.gain ?? 0).toBe(0);
    expect(getSkillCompetence(malformedGroup.state, SKILL)).toBe(before);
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
    const exactBefore = actionMasteryBreakdown(trivial.state, trivial.content, trivialAction, trivialMethod).taskReps;
    expect(trivial.performAction(trivialAction.id, trivialMethod.id)).toBe(true);
    trivial.advanceLoop(2_000);
    expect(actionMasteryBreakdown(trivial.state, trivial.content, trivialAction, trivialMethod).taskReps).toBeGreaterThan(exactBefore);
    expect(trivial.state.loop.log.some((entry) => /no longer teaches much|no longer teaches broader/i.test(entry.text))).toBe(true);
  });

  it("does not let weakness, equipment, death, slower execution, or non-sword methods reset fixed relevance", () => {
    const g = sentryFixture();
    const action = g.content.actions.act_fight_bandit_sentry;
    const sword = action.methods.find((m) => m.id === "method_sword")!;
    setSkillCompetence(g.state, SKILL, 20);
    const baseline = skillPracticeRelevance(g.state, g.content, action, sword);

    g.state.loop.player.status.weaknessStacks = 12;
    g.state.loop.worldState.has_sword = false;
    const slowed = skillPracticeRelevance(g.state, g.content, action, sword);
    expect(slowed).toBe(baseline);

    g.state.loop.ended = { cause: "death", headline: "Again." };
    const afterDeathMarker = skillPracticeRelevance(g.state, g.content, action, sword);
    expect(afterDeathMarker).toBe(baseline);
    g.state.loop.ended = null;

    const normalTime = effectiveActionTimeSec(g.state, g.content, action, sword);
    sword.durationSec *= 2;
    expect(effectiveActionTimeSec(g.state, g.content, action, sword)).toBeGreaterThan(normalTime);
    expect(skillPracticeRelevance(g.state, g.content, action, sword)).toBe(baseline);

    expect(action.methods.find((m) => m.id === "method_evocation")!.skillRelationship).toBeUndefined();
    expect(action.methods.find((m) => m.id === "method_slip_past")!.skillRelationship).toBeUndefined();
  });

  it("combines relevant Skill with exact Mastery, caps aggregate progression at 8x, and leaves unrelated methods alone", () => {
    const g = sentryFixture();
    const action = g.content.actions.act_fight_bandit_sentry;
    const sword = action.methods.find((m) => m.id === "method_sword")!;
    const evocation = action.methods.find((m) => m.id === "method_evocation")!;

    setSkillCompetence(g.state, SKILL, 10);
    const before = actionProgressionBreakdown(g.state, g.content, action, sword);
    expect(before.exactMasteryComplete).toBe(false);
    expect(before.exactMasterySpeed).toBe(1);
    expect(before.skillSpeed).toBeCloseTo(1.1, 8);
    expect(before.totalSpeed).toBeCloseTo(before.masterySpeed * 1.1, 8);

    setSkillCompetence(g.state, SKILL, 100);
    const capped = actionProgressionBreakdown(g.state, g.content, action, sword);
    expect(capped.skillSpeed).toBe(1.75);
    expect(capped.totalSpeed).toBeLessThanOrEqual(8);
    expect(actionProgressionBreakdown(g.state, g.content, action, evocation).skillSpeed).toBe(1);
  });

  it("keeps exact Mastery completion truthful while broad Skill remains independently available", () => {
    const g = sentryFixture();
    const action = g.content.actions.act_fight_bandit_sentry;
    const method = action.methods.find((m) => m.id === "method_sword")!;
    setSkillCompetence(g.state, SKILL, 12);
    g.state.persistent.muscleMemory.lifetimeReps.rep_task_act_fight_bandit_sentry = g.content.balance.mastery.task.hardCapReps;
    expect(exactFamiliarityComplete(g.state, g.content, action)).toBe(true);
    expect(actionProgressionBreakdown(g.state, g.content, action, method).skillSpeed).toBeGreaterThan(1);
  });

  it("keeps Skill transfer out of unrelated authored methods", () => {
    const g = veteranTestGame();
    setSkillCompetence(g.state, SKILL, 20);
    const unrelated: ActionMethod = {
      id: "unrelated",
      label: "Unrelated",
      durationSec: 60,
      costs: [],
      requirements: [],
      effects: [],
    };
    const action = g.content.actions.act_wait;
    expect(actionProgressionBreakdown(g.state, g.content, action, unrelated).skillSpeed).toBe(1);
  });
});

import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { applyFrameworkMetadata } from "../src/content/editableContent";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";
import { actionProgressionBreakdown } from "../src/engine/modifiers";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import {
  applySkillPractice,
  getSkillCeiling,
  getSkillCompetence,
  isSkillKnown,
  setSkillCeiling,
  setSkillCompetence,
  skillCeilingKey,
  skillKnownKey,
} from "../src/engine/skills";
import type { FixedCapabilitySkillChallengeProfile } from "../src/model/content";
import { veteranTestGame } from "./helpers";

const SKILL = "swordsmanship";

function drillFixture() {
  const g = veteranTestGame();
  g.state.loop.currentRegionId = "amulet_hollow";
  g.state.loop.worldState.has_sword = true;
  const action = g.content.actions.act_train_swordplay;
  const method = action.methods.find((m) => m.id === "m_drill")!;
  return { g, action, method };
}

describe("Slice 5 Skill persistence and runtime validation", () => {
  it("keeps competence, current ceiling, and known state across loop reset and save/load", () => {
    const { g } = drillFixture();
    expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(25);
    expect(skillCeilingKey(SKILL) in g.state.persistent.progress).toBe(false);
    expect(isSkillKnown(g.state, SKILL)).toBe(false);

    setSkillCompetence(g.state, SKILL, 12.3456);
    expect(setSkillCeiling(g.state, g.content, SKILL, 40)).toBe(true);
    g.state.persistent.progress[skillKnownKey(SKILL)] = 1;
    g.voluntaryReset();
    g.beginNextLoop();
    const restored = deserializeGameState(serializeGameState(g.state));
    expect(getSkillCompetence(restored, SKILL)).toBe(12.3456);
    expect(getSkillCeiling(restored, g.content, SKILL)).toBe(40);
    expect(isSkillKnown(restored, SKILL)).toBe(true);
  });

  it("repairs malformed ceiling/known values and does not infer recognition from competence or history", () => {
    const { g } = drillFixture();
    setSkillCompetence(g.state, SKILL, 8.5);
    g.state.persistent.muscleMemory.lifetimeReps.rep_group_combat = 999;
    g.state.flags.sentry_defeated = true;
    (g.state.persistent.progress as Record<string, unknown>)[skillCeilingKey(SKILL)] = "80";
    (g.state.persistent.progress as Record<string, unknown>)[skillKnownKey(SKILL)] = true;

    const restored = deserializeGameState(serializeGameState(g.state));
    expect(getSkillCompetence(restored, SKILL)).toBe(8.5);
    expect(getSkillCeiling(restored, g.content, SKILL)).toBe(25);
    expect(isSkillKnown(restored, SKILL)).toBe(false);

    g.state = restored;
    g.state.loop.currentRegionId = "amulet_hollow";
    g.state.loop.worldState.has_sword = true;
    expect(g.performAction("act_train_swordplay", "m_drill")).toBe(true);
    g.advanceLoop(2_000);
    expect(isSkillKnown(g.state, SKILL)).toBe(true);
  });

  it("resolves malformed, below-baseline, and over-100 ceilings back to the authored baseline", () => {
    const { g } = drillFixture();
    for (const malformed of [Number.NaN, -1, 10, 101, Number.POSITIVE_INFINITY]) {
      (g.state.persistent.progress as Record<string, unknown>)[skillCeilingKey(SKILL)] = malformed;
      expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(25);
    }
  });

  it("fails closed for missing Skills/tuning, malformed quality, and absent relationships", () => {
    const { g, action, method } = drillFixture();
    const missingSkill = { ...method, skillRelationship: { ...method.skillRelationship!, skillId: "missing" } };
    expect(actionProgressionBreakdown(g.state, g.content, action, missingSkill).skillSpeed).toBe(1);
    expect(applySkillPractice(g.state, g.content, missingSkill, 600, 1)).toBeNull();

    const badQuality = {
      ...method,
      skillRelationship: {
        ...method.skillRelationship!,
        practice: { ...method.skillRelationship!.practice!, quality: Number.NaN },
      },
    };
    expect(applySkillPractice(g.state, g.content, badQuality, 600, 1)?.gain).toBe(0);

    const absent = { ...method, skillRelationship: undefined };
    expect(applySkillPractice(g.state, g.content, absent, 600, 1)).toBeNull();
    expect(actionProgressionBreakdown(g.state, g.content, action, absent).skillSpeed).toBe(1);

    const missingTuning = cloneContent(g.content);
    delete missingTuning.balance.skillLearning.skills[SKILL];
    expect(actionProgressionBreakdown(g.state, missingTuning, action, method).skillSpeed).toBe(1);
    expect(applySkillPractice(g.state, missingTuning, method, 600, 1)).toBeNull();

    for (const malformed of [null, {}, { selfTaughtCeiling: 25 }]) {
      const malformedTuning = cloneContent(g.content);
      (malformedTuning.balance.skillLearning.skills as unknown as Record<string, unknown>)[SKILL] = malformed;
      expect(() => actionProgressionBreakdown(g.state, malformedTuning, action, method)).not.toThrow();
      expect(actionProgressionBreakdown(g.state, malformedTuning, action, method).skillSpeed).toBe(1);
      expect(() => applySkillPractice(g.state, malformedTuning, method, 600, 1)).not.toThrow();
      expect(applySkillPractice(g.state, malformedTuning, method, 600, 1)).toBeNull();
    }
  });

  it("separates performance relevance from practice relevance", () => {
    const { g, action, method } = drillFixture();
    setSkillCompetence(g.state, SKILL, 10);

    const performanceOnly = {
      ...method,
      skillRelationship: { skillId: SKILL, performance: "time" as const },
    };
    expect(actionProgressionBreakdown(g.state, g.content, action, performanceOnly).skillSpeed).toBeCloseTo(1.2, 8);
    expect(applySkillPractice(g.state, g.content, performanceOnly, 600, 1)).toBeNull();

    const practiceOnly = {
      ...method,
      skillRelationship: {
        ...method.skillRelationship!,
        performance: "none" as const,
      },
    };
    expect(actionProgressionBreakdown(g.state, g.content, action, practiceOnly).skillSpeed).toBe(1);
    const before = getSkillCompetence(g.state, SKILL);
    expect(applySkillPractice(g.state, g.content, practiceOnly, 600, 1)!.gain).toBeGreaterThan(0);
    expect(getSkillCompetence(g.state, SKILL)).toBeGreaterThan(before);
  });

  it.each(["toString", "constructor", "__proto__"])(
    "editable validation rejects prototype-colliding unknown references and tuning key %s",
    (prototypeId) => {
      const base = applyFrameworkMetadata(loadContent());
      const expectRejected = (
        mutate: (content: ReturnType<typeof cloneContent>) => void
      ): void => {
        const edited = cloneContent(base);
        mutate(edited);
        expect(() => validateEditableContent(edited)).toThrow(
          /Skill|skill|profile|mastery group|tuning/i
        );
      };

      expectRejected((content) => {
        content.actions.act_train_swordplay.visibleIf = [
          { type: "skillAtLeast", skillId: prototypeId, competence: 1 },
        ];
      });
      expectRejected((content) => {
        content.actions.act_train_swordplay.methods[0].skillRelationship!.skillId = prototypeId;
      });
      expectRejected((content) => {
        Object.defineProperty(content.balance.skillLearning.skills, prototypeId, {
          value: {
            selfTaughtCeiling: 25,
            baseRatePerEffectiveHour: 3.5,
            plateauSnap: 0.05,
          },
          enumerable: true,
          configurable: true,
          writable: true,
        });
      });
      expectRejected((content) => {
        content.actions.act_train_swordplay.methods[0].skillRelationship!.practice!.challengeProfileId =
          prototypeId;
      });
      expectRejected((content) => {
        (
          content.balance.skillLearning.challengeProfiles
            .fixed_west_sentry as FixedCapabilitySkillChallengeProfile
        ).masteryGroupId = prototypeId;
      });
    },
  );

  it.each(["", "   "])(
    "editable validation rejects blank challengeProfileId %j even when that profile key exists",
    (blankProfileId) => {
      const edited = cloneContent(applyFrameworkMetadata(loadContent()));
      Object.defineProperty(edited.balance.skillLearning.challengeProfiles, blankProfileId, {
        value: { kind: "adaptive" },
        enumerable: true,
        configurable: true,
        writable: true,
      });
      edited.actions.act_train_swordplay.methods[0].skillRelationship!.practice!.challengeProfileId =
        blankProfileId;

      expect(() => validateEditableContent(edited)).toThrow(/non-empty challengeProfileId/i);
    },
  );

  it("editable validation rejects bad Skill references, profiles, performance, quality, balance, and ceilings", () => {
    const base = applyFrameworkMetadata(loadContent());
    const mutations: Array<(content: ReturnType<typeof cloneContent>) => void> = [
      (c) => { c.actions.act_train_swordplay.methods[0].skillRelationship!.skillId = "missing"; },
      (c) => { c.actions.act_train_swordplay.methods[0].skillRelationship!.performance = "speed" as never; },
      (c) => { c.actions.act_train_swordplay.methods[0].skillRelationship!.doubleSpeedEvery = 0; },
      (c) => { Object.assign(c.actions.act_fight_bandit_sentry.methods[0].skillRelationship!, { performance: "none", doubleSpeedEvery: 16 }); },
      (c) => { c.actions.act_train_swordplay.methods[0].skillRelationship!.practice!.quality = 0; },
      (c) => { c.actions.act_train_swordplay.methods[0].skillRelationship!.practice!.challengeProfileId = "missing"; },
      (c) => { c.balance.skillLearning.skills[SKILL].baseRatePerEffectiveHour = 0; },
      (c) => { c.balance.skillLearning.skills[SKILL].plateauSnap = Number.NaN; },
      (c) => { (c.balance.skillLearning.challengeProfiles.fixed_west_sentry as FixedCapabilitySkillChallengeProfile).zeroRelevanceAtOrAbove = 7; },
      (c) => { c.balance.skillLearning.skills[SKILL].selfTaughtCeiling = 101; },
      (c) => { c.balance.skillLearning.skills[SKILL].selfTaughtCeiling = 50; },
      (c) => { c.balance.skillLearning.competenceMax = 101; },
      (c) => { c.balance.skillLearning.performanceMaxSpeed = 0.5; },
      (c) => { c.balance.skillLearning.combinedProgressionMaxSpeed = 0.5; },
      (c) => { c.balance.skillLearning.skills[SKILL].plateauSnap = 101; },
      (c) => { delete c.balance.skillLearning.skills[SKILL]; },
      (c) => { c.balance.skillLearning.skills.missing_skill = { selfTaughtCeiling: 25, baseRatePerEffectiveHour: 3.5, plateauSnap: 0.05 }; },
      (c) => { (c.balance.skillLearning.challengeProfiles.fixed_west_sentry as FixedCapabilitySkillChallengeProfile).fullRelevanceAtOrBelow = -1; },
    ];
    for (const mutate of mutations) {
      const edited = cloneContent(base);
      mutate(edited);
      expect(() => validateEditableContent(edited)).toThrow(/Skill|skill|practice|profile|learning|ceiling|number|performance/i);
    }
  });
});

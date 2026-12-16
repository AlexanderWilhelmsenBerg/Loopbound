import { describe, expect, it, vi } from "vitest";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";
import { actionMasteryBreakdown, effectiveActionTimeSec } from "../src/engine/modifiers";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import {
  getSkillCeiling, getSkillCompetence, getSkillGainThisLoop, isSkillKnown,
  raiseSkillCeilingAtLeast, setSkillCompetence,
} from "../src/engine/skills";
import { skipDialogue, veteranTestGame } from "./helpers";

const SKILL = "sneaking";
const CAPABILITY = "skill_shadowstep_known";
const DRILL = "act_practice_quiet_footwork";
const LESSON = "act_learn_quiet_footwork_from_serah";

function fixture(instructed = true) {
  const g = veteranTestGame();
  g.state.loop.currentRegionId = "village_bellhollow";
  if (instructed) g.state.flags[CAPABILITY] = true;
  const action = g.content.actions[DRILL];
  return { g, action, method: action.methods[0] };
}

describe("Act-1 redesign Slice 2a Sneaking foundation", () => {
  it("authors the contextual Sneaking sources through the existing Skill contract", () => {
    const { g, action, method } = fixture();
    expect(g.content.skills[SKILL]).toMatchObject({ id: SKILL, name: "Sneaking" });
    expect(g.content.balance.skillLearning.skills[SKILL]).toEqual({
      selfTaughtCeiling: 30, baseRatePerEffectiveHour: 5, plateauSnap: 0.05,
    });
    const sources = Object.values(g.content.actions).flatMap((entry) =>
      entry.methods.filter((approach) => approach.skillRelationship?.skillId === SKILL)
        .map((approach) => `${entry.id}/${approach.id}`),
    );
    expect(sources.sort()).toEqual(["act_fight_bandit_sentry/method_slip_past", `${DRILL}/m_practice_quiet_footwork`, "act_infiltrate_bandit_camp/m_infiltrate_camp", "act_follow_brandon/m_follow_brandon"].sort());
    expect(action).toMatchObject({
      regionId: "village_bellhollow", repeatable: true,
      category: "Train", exertion: "Moderate", persistence: ["persistentProgress"],
    });
    expect(method.skillRelationship).toEqual({
      skillId: SKILL, performance: "time",
      practice: { quality: 1, challengeProfileId: "adaptive_self_practice" },
    });
    expect(method.baseTimeCostSec).toBe(600);
    expect(method.practice).toBeUndefined();
    expect(method.grants).toBeUndefined();
    expect(() => validateEditableContent(cloneContent(g.content))).not.toThrow();
  });

  it("keeps source access separate from competence, recognition and Swordsmanship prerequisites", () => {
    const { g } = fixture(false);
    expect(g.visibleActions().map((action) => action.id)).not.toContain(DRILL);
    expect(g.performAction(DRILL)).toBe(false);
    expect(g.performAction(LESSON)).toBe(true);
    expect(g.state.loop.activeTask!.totalLoopSec).toBe(900);
    g.advanceLoop(900);
    skipDialogue(g);
    expect(g.state.flags[CAPABILITY]).toBe(true);
    expect(g.visibleActions().map((action) => action.id)).toContain(DRILL);
    expect(g.visibleActions().map((action) => action.id)).not.toContain(LESSON);
    expect(getSkillCompetence(g.state, SKILL)).toBe(0);
    expect(getSkillCompetence(g.state, "swordsmanship")).toBe(0);
    expect(isSkillKnown(g.state, SKILL)).toBe(false);
    expect(g.performAction(DRILL)).toBe(true);
  });

  it("does not convert old capabilities, Mastery, surveys or deaths into Skill competence", () => {
    const { g } = fixture();
    g.state.persistent.muscleMemory.lifetimeReps.rep_stealth = 10_000;
    g.state.persistent.muscleMemory.lifetimeReps.rep_group_stealth = 10_000;
    g.state.persistent.progress.explore_amulet_hollow = 100;
    g.state = deserializeGameState(serializeGameState(g.state));
    expect(getSkillCompetence(g.state, SKILL)).toBe(0);
    expect(isSkillKnown(g.state, SKILL)).toBe(false);
    expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(30);
    g.endLoop("death");
    g.beginNextLoop();
    expect(g.state.flags[CAPABILITY]).toBe(true);
    expect(getSkillCompetence(g.state, SKILL)).toBe(0);
    expect(isSkillKnown(g.state, SKILL)).toBe(false);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(48 * 3600);
  });

  it("earns the first Skill recognition from resolved lived practice without a completion bonus", () => {
    const { g } = fixture();
    expect(g.performAction(DRILL)).toBe(true);
    g.advanceLoop(600);
    const expected = 5 * (600 / 3600);
    expect(getSkillCompetence(g.state, SKILL)).toBeCloseTo(expected, 8);
    expect(getSkillGainThisLoop(g.state, SKILL)).toBeCloseTo(expected, 8);
    expect(isSkillKnown(g.state, SKILL)).toBe(true);
    expect(g.state.loop.log.filter((entry) => entry.text.includes("Sneaking recognized")))
      .toHaveLength(1);
    expect(g.state.loop.hydration).toBeLessThan(100);
    expect(g.state.loop.satiety).toBeLessThan(100);
    g.voluntaryReset();
    g.beginNextLoop();
    g.state = deserializeGameState(serializeGameState(g.state));
    expect(getSkillCompetence(g.state, SKILL)).toBeCloseTo(expected, 8);
    expect(isSkillKnown(g.state, SKILL)).toBe(true);
    expect(getSkillGainThisLoop(g.state, SKILL)).toBe(0);
  });

  it("retains partial cancelled work through save/load while withholding first recognition", () => {
    const { g } = fixture();
    expect(g.performAction(DRILL)).toBe(true);
    g.advanceLoop(150);
    const earned = getSkillCompetence(g.state, SKILL);
    expect(earned).toBeGreaterThan(0);
    g.cancelTask();
    g.state = deserializeGameState(serializeGameState(g.state));
    expect(getSkillCompetence(g.state, SKILL)).toBe(earned);
    expect(isSkillKnown(g.state, SKILL)).toBe(false);
    expect(g.performAction(DRILL)).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(getSkillCompetence(g.state, SKILL)).toBeGreaterThan(earned);
    expect(isSkillKnown(g.state, SKILL)).toBe(true);
  });

  it("improves only the stealth approach without giving any Mastery credit", () => {
    const { g } = fixture();
    const sentry = g.content.actions.act_fight_bandit_sentry;
    const before = sentry.methods.map((method) => effectiveActionTimeSec(g.state, g.content, sentry, method));
    const beforeReps = JSON.stringify(g.state.persistent.muscleMemory);
    expect(g.performAction(DRILL)).toBe(true);
    g.advanceLoop(600);
    expect(g.state.loop.repsThisLoop).toEqual({});
    expect(JSON.stringify(g.state.persistent.muscleMemory)).toBe(beforeReps);
    setSkillCompetence(g.state, SKILL, 30);
    expect(sentry.methods.map((method) => effectiveActionTimeSec(g.state, g.content, sentry, method)))
      .toEqual([before[0], before[1], before[2] / 1.6]);
    const slip = sentry.methods.find((method) => method.id === "method_slip_past")!;
    expect(slip.requirements).toEqual([{ type: "flag", flag: CAPABILITY, equals: true }]);
    expect(slip.skillRelationship).toEqual({ skillId: SKILL, performance: "time" });
  });

  it("transfers time performance to an unfamiliar relevant Method without exact Mastery", () => {
    const { g, action, method } = fixture();
    const unfamiliar = { ...action, category: "Stealth" as const, id: "test_unfamiliar_sneaking_problem" };
    expect(actionMasteryBreakdown(g.state, g.content, unfamiliar, method).taskReps).toBe(0);
    expect(effectiveActionTimeSec(g.state, g.content, unfamiliar, method)).toBe(600);
    setSkillCompetence(g.state, SKILL, 20);
    expect(effectiveActionTimeSec(g.state, g.content, unfamiliar, method)).toBeCloseTo(600 / 1.4);
    expect(actionMasteryBreakdown(g.state, g.content, unfamiliar, method).taskReps).toBe(0);
  });

  it("awards no hidden overflow at the authored plateau", () => {
    const { g } = fixture();
    setSkillCompetence(g.state, SKILL, 30);
    for (let i = 0; i < 3; i++) {
      expect(g.performAction(DRILL)).toBe(true);
      g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    }
    expect(getSkillCompetence(g.state, SKILL)).toBe(30);
    expect(getSkillGainThisLoop(g.state, SKILL)).toBe(0);
    // A completed drill recognizes existing competence even at the cap.
    expect(isSkillKnown(g.state, SKILL)).toBe(true);
    expect(raiseSkillCeilingAtLeast(g.state, g.content, SKILL, 50)).toBe(true);
    expect(getSkillCompetence(g.state, SKILL)).toBe(30);
    expect(g.performAction(DRILL)).toBe(true);
    g.advanceLoop(60);
    expect(getSkillCompetence(g.state, SKILL)).toBeGreaterThan(30);
    expect(getSkillCompetence(g.state, SKILL)).toBeLessThan(31);
  });

  it("credits safe offline practice once and recognizes it only on live completion", () => {
    const now = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now);
    try {
      const { g } = fixture();
      expect(g.performAction(DRILL)).toBe(true);
      g.state.meta.lastSeenAt = now - 10_000;
      g.applyOfflineProgress();
      const expected = 5 * (600 / 3600);
      expect(getSkillCompetence(g.state, SKILL)).toBeCloseTo(expected, 8);
      expect(isSkillKnown(g.state, SKILL)).toBe(false);
      expect(g.state.loop.activeTask!.remainingLoopSec).toBe(0);
      g.advanceLoop(0.001);
      expect(getSkillCompetence(g.state, SKILL)).toBeCloseTo(expected, 8);
      expect(isSkillKnown(g.state, SKILL)).toBe(true);
    } finally {
      clock.mockRestore();
    }
  });

  it("retains only practice actually lived when deprivation kills the trainee", () => {
    const { g } = fixture();
    g.state.loop.hydration = 0;
    g.state.loop.satiety = 0;
    g.state.loop.health = 0.01;
    expect(g.performAction(DRILL)).toBe(true);
    g.advanceLoop(600);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.loop.inLoopClockSec).toBeCloseTo(2.25, 6);
    expect(getSkillCompetence(g.state, SKILL)).toBeGreaterThan(0);
    expect(getSkillCompetence(g.state, SKILL)).toBeLessThan(0.01);
    expect(g.summary?.newLearning?.some((entry) => entry.text.includes("Sneaking recognized")))
      .toBe(true);
  });
});

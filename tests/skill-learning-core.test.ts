import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { applyFrameworkMetadata } from "../src/content/editableContent";
import { cloneContent } from "../src/content/runtimeOverrides";
import { LoopboundGame } from "../src/engine/LoopboundGame";
import { createLoopState } from "../src/engine/LoopManager";
import {
  applySkillPractice,
  classifySkillLearningState,
  formatPositiveSkillGain,
  getSkillCompetence,
  getSkillGainThisLoop,
  isSkillKnown,
  setSkillCeiling,
  setSkillCompetence,
} from "../src/engine/skills";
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

describe("Slice 5 Skill learning sources and formula", () => {
  it("teaches Swordsmanship at both drills and in the sentry's sword fight", () => {
    const content = loadContent();
    expect(content.balance.skillLearning.skills[SKILL]).toEqual({
      selfTaughtCeiling: 25,
      baseRatePerEffectiveHour: 3.5,
      plateauSnap: 0.05,
    });
    const sources = Object.values(content.actions)
      .flatMap((action) => action.methods.map((method) => ({ action, method })))
      .filter(({ method }) => method.skillRelationship?.skillId === SKILL && method.skillRelationship.practice)
      .map(({ action, method }) => `${action.id}/${method.id}`)
      .sort();
    expect(sources).toEqual([
      "act_fight_bandit_sentry/method_sword",
      "act_practice_watch_swordplay/m_watch_sword_drill",
      "act_practice_watch_swordplay/m_watch_sword_full_rotation",
      "act_train_swordplay/m_drill",
    ]);
    expect(content.actions.act_train_swordplay.methods[0].skillRelationship).toEqual({
      skillId: SKILL,
      performance: "time",
      practice: { quality: 1, challengeProfileId: "adaptive_self_practice" },
    });
    const sentry = content.actions.act_fight_bandit_sentry;
    expect(sentry.methods.find((m) => m.id === "method_sword")!.skillRelationship).toEqual({
      skillId: SKILL,
      performance: "time",
      practice: { quality: 0.75, challengeProfileId: "fixed_west_sentry" },
    });
    expect(sentry.methods.find((m) => m.id === "method_evocation")!.skillRelationship).toBeUndefined();
    expect(sentry.methods.find((m) => m.id === "method_slip_past")!.skillRelationship).toEqual({ skillId: "sneaking", performance: "time" });
    expect(content.actions.act_scavenge_sword.methods.every((m) => !m.skillRelationship)).toBe(true);
  });

  it("learns from lived partial drill time, keeps earned competence on cancellation, and stays hidden", () => {
    const { g } = drillFixture();
    expect(g.performAction("act_train_swordplay", "m_drill")).toBe(true);
    g.advanceLoop(120);
    const learned = getSkillCompetence(g.state, SKILL);
    expect(learned).toBeGreaterThan(0);
    expect(getSkillGainThisLoop(g.state, SKILL)).toBeCloseTo(learned, 8);
    g.cancelTask();
    expect(getSkillCompetence(g.state, SKILL)).toBeCloseTo(learned, 8);
    expect(isSkillKnown(g.state, SKILL)).toBe(false);
  });

  it("recognizes only a resolved positive episode and grants no completion bonus", () => {
    const { g, action, method } = drillFixture();
    const expected = 3.5 * (600 / 3600);
    expect(g.performAction(action.id, method.id)).toBe(true);
    g.advanceLoop(600);
    expect(getSkillCompetence(g.state, SKILL)).toBeCloseTo(expected, 8);
    expect(isSkillKnown(g.state, SKILL)).toBe(true);
  });

  it("retains fatal sentry learning and surfaces first recognition in the player-visible loop summary", () => {
    const g = sentryFixture();
    expect(g.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    g.advanceLoop(4_000);
    expect(g.state.loop.ended).toMatchObject({ cause: "death" });
    expect(getSkillCompetence(g.state, SKILL)).toBeGreaterThan(0);
    expect(isSkillKnown(g.state, SKILL)).toBe(true);
    expect(g.state.persistent.muscleMemory.lifetimeReps.rep_task_act_fight_bandit_sentry ?? 0).toBeGreaterThan(0);
    expect(g.summary?.newLearning).toHaveLength(1);
    expect(g.summary?.newLearning?.[0]?.text).toMatch(/Swordsmanship recognized.*broader transferable technique.*separate from familiarity/i);
    expect(g.state.pendingSummary?.newLearning).toEqual(g.summary?.newLearning);

    g.beginNextLoop();
    expect(g.state.loop.log.length).toBeGreaterThan(0);
    expect(g.state.loop.log.some((entry) => entry.title === "New learning")).toBe(false);
    g.activeDialogue = null;
    g.state.loop.pendingDialogue = null;
    g.state.loop.currentRegionId = g.content.actions.act_fight_bandit_sentry.regionId;
    expect(g.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    g.advanceLoop(4_000);
    expect(g.summary?.newLearning ?? []).toEqual([]);
  });

  it("allows exact safe offline drill learning and keeps sentry offline-ineligible", () => {
    const { g: drill } = drillFixture();
    expect(drill.performAction("act_train_swordplay", "m_drill")).toBe(true);
    const task = drill.state.loop.activeTask;
    if (!task || task.kind !== "action") throw new Error("expected active drill task");
    const fullDuration = task.remainingLoopSec;
    const beforeOffline = getSkillCompetence(drill.state, SKILL);

    drill.state.meta.lastSeenAt = Date.now() - 30_000;
    drill.applyOfflineProgress();

    const afterOffline = getSkillCompetence(drill.state, SKILL);
    const expected = beforeOffline + 3.5 * (fullDuration / 3600);
    expect(afterOffline).toBeCloseTo(expected, 10);
    expect(drill.state.loop.activeTask?.remainingLoopSec ?? 0).toBeLessThanOrEqual(0);

    // Generic offline simulation leaves completion for the first live tick.
    // That tick may finalize the task, but must not invent another 0.001s of practice.
    drill.advanceLoop(1);
    expect(getSkillCompetence(drill.state, SKILL)).toBeCloseTo(afterOffline, 12);
    expect(isSkillKnown(drill.state, SKILL)).toBe(true);

    const sentry = sentryFixture();
    expect(sentry.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    sentry.state.meta.lastSeenAt = Date.now() - 30_000;
    sentry.applyOfflineProgress();
    expect(getSkillCompetence(sentry.state, SKILL)).toBe(0);
  });

  // Regression: a real gain below two-decimal precision must remain visibly positive.
  it("never presents a real positive near-plateau Skill gain as zero", () => {
    const { g } = drillFixture();
    setSkillCompetence(g.state, SKILL, 24.996);
    g.state.persistent.progress["skill:swordsmanship:known"] = 1;
    expect(g.performAction("act_train_swordplay", "m_drill")).toBe(true);
    g.advanceLoop(4_000);
    const gain = getSkillGainThisLoop(g.state, SKILL);
    expect(gain).toBeGreaterThan(0);
    expect(gain).toBeLessThan(0.005);
    expect(formatPositiveSkillGain(gain)).toBe("<0.01");
    const feedback = g.state.loop.log.find((entry) => entry.title === "Swordsmanship improved");
    expect(feedback?.text).toContain("<0.01 broader competence");
    expect(feedback?.text).not.toContain("0.00");
  });

  it("diminishes, snaps exactly to 25, banks no overflow, and needs new practice after a raised ceiling", () => {
    const { g, method } = drillFixture();
    const first = applySkillPractice(g.state, g.content, method, 3_600, 1)!;
    const second = applySkillPractice(g.state, g.content, method, 3_600, 1)!;
    expect(first.gain).toBeGreaterThan(second.gain);

    setSkillCompetence(g.state, SKILL, 24.96);
    expect(applySkillPractice(g.state, g.content, method, 60, 1)!.after).toBe(25);
    const plateau = applySkillPractice(g.state, g.content, method, 36_000, 1)!;
    expect(plateau).toMatchObject({ before: 25, after: 25, gain: 0, reason: "selfTaughtLimit" });

    expect(setSkillCeiling(g.state, g.content, SKILL, 30)).toBe(true);
    expect(getSkillCompetence(g.state, SKILL)).toBe(25);
    const renewed = applySkillPractice(g.state, g.content, method, 60, 1)!;
    expect(renewed.gain).toBeCloseTo(3.5 / 60);
    expect(renewed.after).toBeGreaterThan(25);
    expect(applySkillPractice(g.state, g.content, method, 36_000, 1)!.after).toBe(30);
  });

  it("preserves competence above the current ceiling and awards zero at S >= C", () => {
    const { g, method } = drillFixture();
    setSkillCompetence(g.state, SKILL, 26);
    expect(applySkillPractice(g.state, g.content, method, 36_000, 1)).toMatchObject({
      before: 26,
      after: 26,
      gain: 0,
      reason: "selfTaughtLimit",
    });
    expect(getSkillCompetence(g.state, SKILL)).toBe(26);
  });

  it("uses the accepted engine-owned learning-state thresholds", () => {
    expect(classifySkillLearningState(0, 25)).toBe("Learning through practice");
    expect(classifySkillLearningState(17, 25)).toBe("Learning more slowly");
    expect(classifySkillLearningState(23, 25)).toBe("Near the limit of self-teaching");
    expect(classifySkillLearningState(25, 25)).toBe("Self-taught limit reached");
  });
});

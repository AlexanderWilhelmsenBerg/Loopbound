import { describe, expect, it } from "vitest";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";
import { conditionMet } from "../src/engine/conditions";
import {
  formatHealth,
  healthDamageForSeconds,
  healthSeverity,
} from "../src/engine/health";
import {
  actionMasteryBreakdown,
  effectiveActionTimeSec,
  practiceReps,
} from "../src/engine/modifiers";
import { D } from "../src/engine/num";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import { getSkillCompetence } from "../src/engine/skills";
import { veteranTestGame } from "./helpers";

const SENTRY = "act_fight_bandit_sentry";
const SWORD = "method_sword";
const EVOCATION = "method_evocation";
const SLIP = "method_slip_past";
const REST = "act_rest_tend_self";
const REST_METHOD = "method_rest_tend";

function sentryGame() {
  const g = veteranTestGame();
  g.state.loop.currentRegionId = "amulet_hollow";
  return g;
}

function readySword(g: ReturnType<typeof sentryGame>): void {
  g.state.loop.worldState.has_sword = true;
}

function readyEvocation(g: ReturnType<typeof sentryGame>): void {
  // A legitimate tier-1 caster has learned the tier-1 formula. Without this
  // retained Knowledge, the existing magic gate correctly demotes the
  // impossible hand-edited level and parks XP at the boundary.
  g.state.flags.school_evocation_known = true;
  g.state.persistent.aptitude.evocation.level = 1;
  g.state.loop.resources.mana = D(20);
}

describe("Slice 8 Health state, disclosure and repair", () => {
  it("starts every body at 100 Health with disclosure reset", () => {
    const g = veteranTestGame();
    expect(g.state.loop.health).toBe(100);
    expect(g.state.loop.healthDisclosed).toBe(false);

    g.state.loop.health = 12.5;
    g.state.loop.healthDisclosed = true;
    g.endLoop("voluntary_reset");
    g.beginNextLoop();

    expect(g.state.loop.health).toBe(100);
    expect(g.state.loop.healthDisclosed).toBe(false);
  });

  it("preserves legitimate same-loop wounds and disclosure across save/load", () => {
    const g = veteranTestGame();
    g.state.loop.health = 63.5;
    g.state.loop.healthDisclosed = true;
    const restored = deserializeGameState(serializeGameState(g.state));

    expect(restored.loop.health).toBe(63.5);
    expect(restored.loop.healthDisclosed).toBe(true);
  });

  it("repairs missing old Health to 100, clamps finite values, and fails malformed present Health toward death", () => {
    const g = veteranTestGame();
    const raw = JSON.parse(serializeGameState(g.state));

    delete raw.loop.health;
    expect(deserializeGameState(JSON.stringify(raw)).loop.health).toBe(100);

    raw.loop.health = 123;
    expect(deserializeGameState(JSON.stringify(raw)).loop.health).toBe(100);

    raw.loop.health = -7;
    expect(deserializeGameState(JSON.stringify(raw)).loop.health).toBe(0);

    raw.loop.health = null;
    expect(deserializeGameState(JSON.stringify(raw)).loop.health).toBe(0);

    raw.loop.health = "healthy";
    expect(deserializeGameState(JSON.stringify(raw)).loop.health).toBe(0);
  });

  it("uses the approved presentation severity and precision boundaries", () => {
    expect(healthSeverity(100)).toBe("Healthy");
    expect(healthSeverity(99.9)).toBe("Injured");
    expect(healthSeverity(25.1)).toBe("Injured");
    expect(healthSeverity(25)).toBe("Critical");
    expect(healthSeverity(0.01)).toBe("Critical");
    expect(healthSeverity(0)).toBe("Dead");

    expect(formatHealth(100)).toBe("100");
    expect(formatHealth(63.59)).toBe("63.5");
    expect(formatHealth(0.09)).toBe("<0.1");
    expect(formatHealth(0)).toBe("0");
  });

  it("discloses known danger only once the Method is legitimately renderable", () => {
    const g = sentryGame();
    const sword = g.content.actions[SENTRY].methods.find((m) => m.id === SWORD)!;

    expect(g.methodDiscovered(sword)).toBe(true);
    expect(g.methodAvailable(sword)).toBe(false);
    g.discloseKnownDangerForVisibleActions();
    expect(g.state.loop.healthDisclosed).toBe(false);

    readySword(g);
    g.discloseKnownDangerForVisibleActions();
    expect(g.state.loop.healthDisclosed).toBe(true);

    g.state.loop.health = 100;
    expect(g.state.loop.healthDisclosed).toBe(true);
  });

  it("keeps onFirstLoss danger undisclosed until real damage happens", () => {
    const g = sentryGame();
    readySword(g);
    const sword = g.content.actions[SENTRY].methods.find((m) => m.id === SWORD)!;
    sword.danger = { ...sword.danger!, disclosure: "onFirstLoss" };

    g.discloseKnownDangerForVisibleActions();
    expect(g.state.loop.healthDisclosed).toBe(false);

    expect(g.performAction(SENTRY, SWORD)).toBe(true);
    expect(g.state.loop.healthDisclosed).toBe(false);
    g.advanceLoop(30);

    expect(g.state.loop.health).toBeLessThan(100);
    expect(g.state.loop.healthDisclosed).toBe(true);
  });

  it("preserves wound, disclosure, active dangerous task and earned practice across same-loop save/load", () => {
    const g = sentryGame();
    readySword(g);
    const action = g.content.actions[SENTRY];
    const sword = action.methods.find((m) => m.id === SWORD)!;
    const mastery = actionMasteryBreakdown(g.state, g.content, action, sword);

    expect(g.performAction(SENTRY, SWORD)).toBe(true);
    g.advanceLoop(30);
    const before = {
      health: g.state.loop.health,
      disclosed: g.state.loop.healthDisclosed,
      remaining: g.state.loop.activeTask!.remainingLoopSec,
      exact: practiceReps(g.state, mastery.taskRepId),
    };

    const restored = deserializeGameState(serializeGameState(g.state));
    expect(restored.loop.health).toBeCloseTo(before.health, 10);
    expect(restored.loop.healthDisclosed).toBe(before.disclosed);
    expect(restored.loop.activeTask).toMatchObject({
      kind: "action",
      id: SENTRY,
      methodId: SWORD,
    });
    expect(restored.loop.activeTask!.remainingLoopSec).toBeCloseTo(before.remaining, 10);
    expect(practiceReps(restored, mastery.taskRepId)).toBeCloseTo(before.exact, 10);
  });
});

describe("Slice 8 deterministic continuous danger", () => {
  it("deals 0.7916666667 Health for 30 seconds at 95/hour", () => {
    expect(healthDamageForSeconds(95, 30)).toBeCloseTo(0.7916666667, 9);
  });

  it("is invariant to live chunk partitioning for the same dangerous execution", () => {
    const one = sentryGame();
    const many = sentryGame();
    readyEvocation(one);
    readyEvocation(many);

    expect(one.performAction(SENTRY, EVOCATION)).toBe(true);
    expect(many.performAction(SENTRY, EVOCATION)).toBe(true);

    one.advanceLoop(120);
    for (let i = 0; i < 12; i += 1) many.advanceLoop(10);

    expect(one.state.loop.health).toBeCloseTo(many.state.loop.health, 10);
    expect(one.state.loop.activeTask?.remainingLoopSec).toBeCloseTo(
      many.state.loop.activeTask?.remainingLoopSec ?? 0,
      10,
    );
  });

  it("keeps dangerous Swordsmanship and Mastery invariant across equivalent caller partitions", () => {
    const makeRun = () => {
      const g = sentryGame();
      readySword(g);
      const action = g.content.actions[SENTRY];
      const method = action.methods.find((m) => m.id === SWORD)!;
      expect(g.performAction(SENTRY, SWORD)).toBe(true);
      return { g, action, method };
    };

    const single = makeRun();
    const byThirty = makeRun();
    const byTen = makeRun();

    single.g.advanceLoop(120);
    for (let i = 0; i < 4; i += 1) byThirty.g.advanceLoop(30);
    for (let i = 0; i < 12; i += 1) byTen.g.advanceLoop(10);

    const snapshot = ({ g, action, method }: ReturnType<typeof makeRun>) => {
      const mastery = actionMasteryBreakdown(g.state, g.content, action, method);
      return {
        health: g.state.loop.health,
        loopClock: g.state.loop.inLoopClockSec,
        remaining: g.state.loop.activeTask?.remainingLoopSec ?? 0,
        swordsmanship: getSkillCompetence(g.state, "swordsmanship"),
        exactMastery: mastery.taskReps,
        broadMastery: mastery.groupReps,
      };
    };

    const expected = snapshot(single);
    for (const actual of [snapshot(byThirty), snapshot(byTen)]) {
      expect(actual.health).toBeCloseTo(expected.health, 10);
      expect(actual.loopClock).toBeCloseTo(expected.loopClock, 10);
      expect(actual.remaining).toBeCloseTo(expected.remaining, 10);
      expect(actual.swordsmanship).toBeCloseTo(expected.swordsmanship, 10);
      expect(actual.exactMastery).toBeCloseTo(expected.exactMastery, 10);
      expect(actual.broadMastery).toBeCloseTo(expected.broadMastery, 10);
    }
  });

  it("does not drain or regenerate Health during safe lived time", () => {
    const g = veteranTestGame();
    g.state.loop.health = 63.5;
    for (let i = 0; i < 2; i++) {
      expect(g.performAction("act_explore_amulet_hollow")).toBe(true);
      g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    }

    expect(g.state.loop.health).toBe(63.5);
  });

  it("makes fresh Swordplay fatal around the exact Health boundary without completion rewards", () => {
    const g = sentryGame();
    readySword(g);
    const action = g.content.actions[SENTRY];
    const sword = action.methods.find((m) => m.id === SWORD)!;
    const mastery = actionMasteryBreakdown(g.state, g.content, action, sword);
    const skillBefore = getSkillCompetence(g.state, "swordsmanship");

    expect(effectiveActionTimeSec(g.state, g.content, action, sword)).toBeCloseTo(13_500, 8);
    expect(g.performAction(SENTRY, SWORD)).toBe(true);
    g.advanceLoop(4_000);

    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.loop.health).toBe(0);
    expect(g.state.loop.inLoopClockSec).toBeCloseTo((100 * 3600) / 95, 6);
    expect(g.state.loop.worldState.sentry_down).not.toBe(true);
    expect(g.state.flags.first_sentry_win).not.toBe(true);
    expect(g.summary?.headline).toBe(
      "The Hollow sentry kills you. You remember every exchange that came before the end.",
    );
    expect(g.summary?.interruptedAction).toMatchObject({
      actionLabel: "Deal with the bandit sentry",
      methodLabel: "Swordplay",
      reason: "health",
    });

    // Lived execution teaches; zero Health adds no separate award.
    expect(g.state.persistent.muscleMemory.lifetimeReps[mastery.taskRepId]).toBeGreaterThan(6);
    expect(g.state.persistent.muscleMemory.lifetimeReps[mastery.taskRepId]).toBeLessThan(7);
    expect(g.state.persistent.muscleMemory.lifetimeReps[mastery.groupRepId!]).toBeGreaterThan(0);
    expect(getSkillCompetence(g.state, "swordsmanship")).toBeGreaterThan(skillBefore);
  });

  it("lets minimally qualified Evocation survive through shorter exposure", () => {
    const g = sentryGame();
    readyEvocation(g);
    const action = g.content.actions[SENTRY];
    const method = action.methods.find((m) => m.id === EVOCATION)!;
    const duration = effectiveActionTimeSec(g.state, g.content, action, method);

    expect(duration).toBeCloseTo(528, 8);
    expect(g.performAction(SENTRY, EVOCATION)).toBe(true);
    g.advanceLoop(duration + 1);

    expect(g.state.loop.ended).toBeNull();
    expect(g.state.loop.worldState.sentry_down).toBe(true);
    expect(g.state.loop.health).toBeCloseTo(100 - (95 * 528) / 3600, 7);
    expect(100 - g.state.loop.health).toBeCloseTo(13.9333333333, 7);
  });

  it("suppresses Evocation completion XP and victory when Health reaches zero first", () => {
    const g = sentryGame();
    readyEvocation(g);
    g.state.loop.health = 5;
    const xpBefore = g.state.persistent.aptitude.evocation.xp.toString();

    expect(g.performAction(SENTRY, EVOCATION)).toBe(true);
    g.advanceLoop(600);

    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.loop.worldState.sentry_down).not.toBe(true);
    expect(g.state.persistent.aptitude.evocation.xp.toString()).toBe(xpBefore);
  });

  it("keeps Slip past him physically safe and discovery-gated", () => {
    const hidden = sentryGame();
    hidden.state.flags.skill_shadowstep_known = true;
    expect(hidden.performAction(SENTRY, SLIP)).toBe(false);
    expect(hidden.state.loop.health).toBe(100);
    expect(hidden.state.loop.inLoopClockSec).toBe(0);

    const g = sentryGame();
    g.state.flags.skill_shadowstep_known = true;
    g.state.persistent.journal.topics.push("poi_hollow_west_watch");
    expect(g.performAction(SENTRY, SLIP)).toBe(true);
    const duration = g.state.loop.activeTask!.remainingLoopSec;
    g.advanceLoop(duration + 1);

    expect(g.state.loop.health).toBe(100);
    expect(g.state.loop.worldState.sentry_slipped).toBe(true);
    expect(g.state.loop.worldState.sentry_down).toBe(true);
  });

  it("does not advance dangerous work, damage or practice while offline", () => {
    const g = sentryGame();
    readySword(g);
    const action = g.content.actions[SENTRY];
    const sword = action.methods.find((m) => m.id === SWORD)!;
    const mastery = actionMasteryBreakdown(g.state, g.content, action, sword);

    expect(g.performAction(SENTRY, SWORD)).toBe(true);
    const remaining = g.state.loop.activeTask!.remainingLoopSec;
    const health = g.state.loop.health;
    const exact = practiceReps(g.state, mastery.taskRepId);

    g.state.meta.lastSeenAt = Date.now() - 60 * 60 * 1000;
    g.applyOfflineProgress();

    expect(g.state.loop.activeTask?.remainingLoopSec).toBe(remaining);
    expect(g.state.loop.health).toBe(health);
    expect(practiceReps(g.state, mastery.taskRepId)).toBe(exact);
    expect(g.offlineReport).toBeNull();
  });

  it("never awards more dangerous practice for starting at lower Health", () => {
    const run = (health: number) => {
      const g = sentryGame();
      readySword(g);
      const action = g.content.actions[SENTRY];
      const sword = action.methods.find((m) => m.id === SWORD)!;
      const mastery = actionMasteryBreakdown(g.state, g.content, action, sword);
      g.state.loop.health = health;
      expect(g.performAction(SENTRY, SWORD)).toBe(true);
      g.advanceLoop(4_000);
      expect(g.state.loop.ended?.cause).toBe("death");
      return g.state.persistent.muscleMemory.lifetimeReps[mastery.taskRepId] ?? 0;
    };

    const full = run(100);
    const half = run(50);
    expect(half).toBeLessThan(full);
    expect(half).toBeCloseTo(full / 2, 6);
  });

  it("keeps damage and spent cost when a cancellable dangerous Method is abandoned", () => {
    const g = sentryGame();
    readyEvocation(g);
    g.state.loop.health = 80;
    const healthBefore = g.state.loop.health;
    const manaBefore = g.state.loop.resources.mana.toNumber();
    const xpBefore = g.state.persistent.aptitude.evocation.xp.toString();

    expect(g.performAction(SENTRY, EVOCATION)).toBe(true);
    expect(g.state.loop.resources.mana.toNumber()).toBe(manaBefore - 6);
    g.advanceLoop(30);
    const wounded = g.state.loop.health;
    expect(wounded).toBeLessThan(healthBefore);

    g.cancelTask();
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.health).toBe(wounded);
    expect(g.state.loop.resources.mana.toNumber()).toBe(manaBefore - 6);
    expect(g.state.persistent.aptitude.evocation.xp.toString()).toBe(xpBefore);
    expect(g.state.loop.worldState.sentry_down).not.toBe(true);

    expect(g.performAction(SENTRY, EVOCATION)).toBe(true);
    expect(g.state.loop.health).toBe(wounded);
  });

  it("lets Health-zero win an exact completion tie", () => {
    const g = sentryGame();
    readyEvocation(g);
    const action = g.content.actions[SENTRY];
    const method = action.methods.find((m) => m.id === EVOCATION)!;
    const duration = effectiveActionTimeSec(g.state, g.content, action, method);
    method.danger = {
      ...method.danger!,
      healthDamagePerHour: (100 * 3600) / duration,
    };
    const xpBefore = g.state.persistent.aptitude.evocation.xp.toString();

    expect(g.performAction(SENTRY, EVOCATION)).toBe(true);
    g.advanceLoop(duration);

    expect(g.state.loop.health).toBe(0);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.loop.worldState.sentry_down).not.toBe(true);
    expect(g.state.persistent.aptitude.evocation.xp.toString()).toBe(xpBefore);
    expect(g.summary?.interruptedAction?.methodLabel).toBe("Evocation");
  });
});

describe("Slice 8 recovery", () => {
  it("authors one Hollow-only 30-minute completion recovery with no mastery compression", () => {
    const g = sentryGame();
    const rest = g.content.actions[REST];
    const method = rest.methods.find((m) => m.id === REST_METHOD)!;

    expect(rest.regionId).toBe("amulet_hollow");
    expect(rest.visibleIf).toEqual([{ type: "healthBelow", value: 100 }]);
    expect(method.requirements).toEqual([
      { type: "needAbove", need: "hydration", value: 0 },
      { type: "needAbove", need: "satiety", value: 0 },
    ]);
    expect(method.baseTimeCostSec).toBe(1800);
    expect(method.grants).toEqual([{ type: "restoreHealth", amount: 20 }]);
    expect(method.mastery).toEqual({ taskRepGain: 0, groupRepGain: 0 });

    g.state.loop.health = 80;
    expect(effectiveActionTimeSec(g.state, g.content, rest, method)).toBe(1800);
    expect(g.performAction(REST, REST_METHOD)).toBe(true);
    g.advanceLoop(1800);
    expect(g.state.loop.health).toBe(100);

    g.state.loop.health = 80;
    expect(effectiveActionTimeSec(g.state, g.content, rest, method)).toBe(1800);
  });

  it("restores nothing when cancelled at 1,799 seconds and clamps completion at 100", () => {
    const cancelled = sentryGame();
    cancelled.state.loop.health = 50;
    expect(cancelled.performAction(REST, REST_METHOD)).toBe(true);
    cancelled.advanceLoop(1799);
    expect(cancelled.state.loop.health).toBe(50);
    cancelled.cancelTask();
    expect(cancelled.state.loop.health).toBe(50);

    const completed = sentryGame();
    completed.state.loop.health = 91;
    expect(completed.performAction(REST, REST_METHOD)).toBe(true);
    completed.advanceLoop(1800);
    expect(completed.state.loop.health).toBe(100);
  });

  it("cannot spend time resting at full Health and uses strict healthBelow semantics", () => {
    const g = sentryGame();
    const rest = g.content.actions[REST];

    expect(g.visibleActions().map((a) => a.id)).not.toContain(REST);
    expect(g.performAction(REST, REST_METHOD)).toBe(false);

    g.state.loop.health = 99.9;
    expect(conditionMet(g.state, g.content, { type: "healthBelow", value: 100 })).toBe(true);
    expect(g.visibleActions().map((a) => a.id)).toContain(REST);
    expect(conditionMet(g.state, g.content, { type: "healthBelow", value: 0 })).toBe(false);
  });

  it("restores exact non-clamped recovery and grants no progression of its own", () => {
    const g = sentryGame();
    g.state.loop.health = 78;
    const repsBefore = { ...g.state.loop.repsThisLoop };
    const skillBefore = getSkillCompetence(g.state, "swordsmanship");
    const aptitudeBefore = g.state.persistent.aptitude.evocation.xp.toString();
    const journalBefore = [...g.state.persistent.journal.topics];
    const flagsBefore = { ...g.state.flags };

    expect(g.performAction(REST, REST_METHOD)).toBe(true);
    g.advanceLoop(1800);

    expect(g.state.loop.health).toBe(98);
    expect(g.state.loop.repsThisLoop).toEqual(repsBefore);
    expect(getSkillCompetence(g.state, "swordsmanship")).toBe(skillBefore);
    expect(g.state.persistent.aptitude.evocation.xp.toString()).toBe(aptitudeBefore);
    expect(g.state.persistent.journal.topics).toEqual(journalBefore);
    expect(g.state.flags).toEqual(flagsBefore);
    expect(g.visibleActions().map((a) => a.id)).toContain(REST);
  });

  it("allows safe offline Rest time but heals only when normal completion resolves", () => {
    const g = sentryGame();
    g.state.loop.health = 50;
    expect(g.performAction(REST, REST_METHOD)).toBe(true);

    g.state.meta.lastSeenAt = Date.now() - 31_000;
    g.applyOfflineProgress();

    expect(g.state.loop.health).toBe(50);
    expect(g.state.loop.activeTask?.id).toBe(REST);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBeLessThanOrEqual(0);
    expect(g.offlineReport).not.toBeNull();

    g.advanceLoop(1);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.health).toBe(70);
  });
});

describe("Slice 8 editable-content validation", () => {
  it("accepts the shipped danger, recovery and healthBelow authoring", () => {
    const g = sentryGame();
    expect(() => validateEditableContent(cloneContent(g.content))).not.toThrow();
  });

  it("rejects malformed danger, recovery and healthBelow data", () => {
    const g = sentryGame();

    const rate = cloneContent(g.content);
    rate.actions[SENTRY].methods.find((m) => m.id === SWORD)!.danger!.healthDamagePerHour = 0;
    expect(() => validateEditableContent(rate)).toThrow(/healthDamagePerHour/i);

    const disclosure = cloneContent(g.content);
    (disclosure.actions[SENTRY].methods.find((m) => m.id === SWORD)!.danger as any).disclosure =
      "sometimes";
    expect(() => validateEditableContent(disclosure)).toThrow(/danger\.disclosure/i);

    const recovery = cloneContent(g.content);
    (recovery.actions[REST].methods[0].grants![0] as any).amount = Number.NaN;
    expect(() => validateEditableContent(recovery)).toThrow(/restoreHealth amount/i);

    const threshold = cloneContent(g.content);
    (threshold.actions[REST].visibleIf![0] as any).value = 101;
    expect(() => validateEditableContent(threshold)).toThrow(/healthBelow.*100/i);
  });
});

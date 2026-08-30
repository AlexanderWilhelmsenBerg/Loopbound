import { describe, expect, it } from "vitest";
import {
  actionSpeedMultiplier,
  effectiveActionTimeSec,
  effectiveMethodTimeSec,
  effectiveTravelTimeSec,
  masterySpeedMultiplier,
  travelPracticeRepId,
  travelSpeedMultiplier,
} from "../src/engine/modifiers";
import { skipDialogue, veteranTestGame } from "./helpers";

describe("automatic mastery, combat wall and knowledge-gated magic progression", () => {
  it("makes the sentry a 3h45m wall where deaths continuously teach swordplay until mastery wins", () => {
    const g = veteranTestGame();
    const action = g.content.actions.act_fight_bandit_sentry;
    const method = action.methods.find((m) => m.id === "method_sword")!;

    expect(method.baseTimeCostSec).toBe(13_500);
    expect(method.primaryStat).toBe("combatAptitude:swordplay");
    expect(method.practice?.repId).toBe("rep_swordplay");
    expect(method.committed).toBe(true);
    expect(method.requirements?.some((c) => c.type === "muscleMemoryUpgrade")).toBe(false);

    let deaths = 0;
    let previousStartTime = effectiveMethodTimeSec(g.state, g.content, method);
    expect(previousStartTime).toBe(13_500);

    while (deaths < 8) {
      g.state.loop.worldState.has_sword = true;
      const beforeLifetime = g.state.persistent.muscleMemory.lifetimeReps.rep_swordplay ?? 0;
      const startTime = effectiveMethodTimeSec(g.state, g.content, method);
      expect(startTime).toBeLessThanOrEqual(previousStartTime);

      expect(g.performAction(action.id, method.id)).toBe(true);
      g.cancelTask();
      expect(g.state.loop.activeTask?.id).toBe(action.id);

      g.advanceLoop(startTime + 60);

      if (g.state.loop.ended) {
        deaths += 1;
        expect(g.state.loop.ended.cause).toBe("death");
        const afterLifetime = g.state.persistent.muscleMemory.lifetimeReps.rep_swordplay ?? 0;
        expect(afterLifetime).toBeGreaterThan(beforeLifetime);
        expect(g.summary?.muscleMemory.perAction.some((row) => row.repId === "rep_swordplay")).toBe(true);

        previousStartTime = startTime;
        g.beginNextLoop();
        skipDialogue(g);
        continue;
      }

      expect(g.state.loop.worldState.sentry_down).toBe(true);
      expect(g.state.loop.worldState.path_open).toBe(true);
      break;
    }

    expect(deaths).toBeGreaterThanOrEqual(3);
    expect(deaths).toBeLessThanOrEqual(6);
    expect(g.state.loop.worldState.sentry_down).toBe(true);
    expect(masterySpeedMultiplier(g.state, "rep_swordplay")).toBeGreaterThan(3);
  });

  it("automatically makes repeated ordinary actions faster without spending points", () => {
    const g = veteranTestGame();
    const action = g.content.actions.act_search_hollow_herbs;
    const method = action.methods[0];
    const noviceTime = effectiveActionTimeSec(g.state, g.content, action, method);
    const noviceSpeed = actionSpeedMultiplier(g.state, g.content, action, method);

    g.state.loop.repsThisLoop.rep_foraging = 5;
    const practicedTime = effectiveActionTimeSec(g.state, g.content, action, method);
    const practicedSpeed = actionSpeedMultiplier(g.state, g.content, action, method);

    expect(noviceSpeed).toBeCloseTo(1, 5);
    expect(practicedTime).toBeLessThan(noviceTime);
    expect(practicedSpeed).toBeGreaterThan(noviceSpeed);
    expect(g.state.persistent.muscleMemory.points.eq(0)).toBe(true);
  });

  it("learns local travel familiarity automatically without speeding unseen areas", () => {
    const g = veteranTestGame();
    g.state.loop.worldState.path_open = true;
    const base = 900;
    const origin = "amulet_hollow";
    const hollowRep = travelPracticeRepId(origin);
    const before = effectiveTravelTimeSec(g.state, g.content, base, origin);
    const unseenForestBefore = travelSpeedMultiplier(g.state, "forest_path");

    expect(g.travelTo("forest_path")).toBe(true);
    g.advanceLoop(before + 1);
    expect(g.state.loop.currentRegionId).toBe("forest_path");
    expect(g.state.loop.repsThisLoop[hollowRep]).toBe(1);

    const after = effectiveTravelTimeSec(g.state, g.content, base, origin);
    expect(after).toBeLessThan(before);
    expect(travelSpeedMultiplier(g.state, origin)).toBeGreaterThan(1);
    expect(travelSpeedMultiplier(g.state, "forest_path")).toBe(unseenForestBefore);
  });

  it("does not let offline progress skip through dangerous committed combat", () => {
    const g = veteranTestGame();
    g.state.loop.worldState.has_sword = true;
    expect(g.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    const remaining = g.state.loop.activeTask!.remainingLoopSec;

    g.state.meta.lastSeenAt = Date.now() - 1000 * 60 * 60;
    g.applyOfflineProgress();

    expect(g.state.loop.activeTask?.id).toBe("act_fight_bandit_sentry");
    expect(g.state.loop.activeTask?.remainingLoopSec).toBe(remaining);
  });

  it("does not unlock Evocation merely because the player wore the amulet", () => {
    const g = veteranTestGame();
    expect(g.state.flags.wore_amulet_once).toBe(true);
    expect(g.schoolUnlocked("evocation")).toBe(false);
    expect(g.startStudy("evocation")).toBe(false);

    const examined = g.content.storyEvents.find((event) => event.id === "evt_examined_amulet");
    expect(examined?.effects).not.toContainEqual({
      type: "setFlag",
      flag: "school_manaControl_known",
      value: true,
    });
  });

  it("requires a real book/tutor source before a school can be practiced", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";

    expect(g.performAction("act_rare_magic_shelf", "m_learn_evocation_tier_1")).toBe(true);
    g.advanceLoop(1900);

    expect(g.state.flags.school_evocation_known).toBe(true);
    expect(g.schoolUnlocked("evocation")).toBe(true);
    expect(g.startStudy("evocation")).toBe(true);
  });

  it("lets practice fill a magic boundary but refuses to cross without the next spell or lesson", () => {
    const g = veteranTestGame();
    g.state.flags.school_evocation_known = true;

    g.grantAptitudeXp("evocation", 100_000, "instruction");
    expect(g.state.persistent.aptitude.evocation.level).toBe(1);
    expect(g.state.flags.magic_evocation_tier_2_known).not.toBe(true);

    expect(g.startStudy("evocation")).toBe(true);
    g.advanceLoop(200);
    expect(g.state.persistent.aptitude.evocation.level).toBe(1);
    expect(g.state.loop.activeTask).toBeNull();

    g.state.loop.currentRegionId = "village_bellhollow";
    expect(g.performAction("act_rare_magic_shelf", "m_learn_evocation_tier_2")).toBe(true);
    g.advanceLoop(2500);
    expect(g.state.flags.magic_evocation_tier_2_known).toBe(true);

    g.grantAptitudeXp("evocation", 1_000, "instruction");
    expect(g.state.persistent.aptitude.evocation.level).toBe(2);
    g.grantAptitudeXp("evocation", 100_000, "instruction");
    expect(g.state.persistent.aptitude.evocation.level).toBe(2);
  });

  it("hard-caps aptitude at the highest authored tier even after every lesson is known", () => {
    const g = veteranTestGame();
    g.state.flags.school_evocation_known = true;
    for (let tier = 2; tier <= 5; tier += 1) {
      g.state.flags[`magic_evocation_tier_${tier}_known`] = true;
    }

    g.grantAptitudeXp("evocation", 10_000_000, "instruction");
    expect(g.state.persistent.aptitude.evocation.level).toBe(5);
  });

  it("gives every magical tier an authored knowledge requirement", () => {
    const g = veteranTestGame();
    for (const school of Object.values(g.content.schools)) {
      expect(school.unlockCondition?.some((c) => c.type === "flag" && String(c.flag).startsWith("school_"))).toBe(true);
      for (const tier of school.tiers) {
        expect(tier.knowledgeFlag, `${school.id} tier ${tier.tier}`).toBeTruthy();
        expect(tier.knowledgeHint, `${school.id} tier ${tier.tier}`).toBeTruthy();
      }
    }
  });
});

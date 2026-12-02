import { describe, expect, it } from "vitest";
import {
  actionMasteryBreakdown,
  actionSpeedMultiplier,
  effectiveActionTimeSec,
  effectiveTravelTimeSec,
  groupPracticeRepId,
  taskPracticeRepId,
  travelPracticeRepId,
  travelSpeedMultiplier,
} from "../src/engine/modifiers";
import { skipDialogue, veteranTestGame } from "./helpers";
import { D } from "../src/engine/num";

function readEvocationFoundation(g: ReturnType<typeof veteranTestGame>) {
  g.state.loop.currentRegionId = "village_bellhollow";
  g.state.flags.sema_commission_known = true;
  g.state.loop.resources.sema_archive_key = D(1);
  expect(g.performAction("act_rare_magic_shelf", "m_open_magic_cabinet")).toBe(true);
  g.advanceLoop(300); skipDialogue(g);
  for (let i = 0; i < 4; i++) {
    expect(g.performAction("act_read_magic_foundation_glyphs")).toBe(true);
    g.advanceLoop(900);
  }
  g.state.flags.magic_reference_sources_legacy = true;
  for (let i = 0; i < 4; i++) {
    expect(g.performAction("act_read_magic_foundation_evocation")).toBe(true);
    g.advanceLoop(900);
  }
}

describe("automatic mastery, combat wall and knowledge-gated magic progression", () => {
  it("makes the sentry a 3h45m wall where two fatal attempts teach enough for the third to complete", () => {
    const g = veteranTestGame();
    const action = g.content.actions.act_fight_bandit_sentry;
    const method = action.methods.find((m) => m.id === "method_sword")!;

    expect(method.baseTimeCostSec).toBe(13_500);
    expect(method.primaryStat).toBe("combatAptitude:swordplay");
    expect(method.practice?.repId).toBe("rep_swordplay");
    expect(method.committed).toBe(true);

    const exactCap = g.content.balance.mastery.task.hardCapReps;
    const groupRepId = actionMasteryBreakdown(g.state, g.content, action, method).groupRepId!;
    let deaths = 0;
    let previousStartTime = effectiveActionTimeSec(g.state, g.content, action, method);
    expect(previousStartTime).toBe(13_500);

    while (deaths < 12) {
      g.state.loop.worldState.has_sword = true;
      const taskRep = taskPracticeRepId(action, method);
      const beforeLifetime = g.state.persistent.muscleMemory.lifetimeReps[taskRep] ?? 0;
      const beforeBroadLifetime = g.state.persistent.muscleMemory.lifetimeReps[groupRepId] ?? 0;
      const startTime = effectiveActionTimeSec(g.state, g.content, action, method);
      expect(startTime).toBeLessThanOrEqual(previousStartTime);

      expect(g.performAction(action.id, method.id)).toBe(true);
      g.cancelTask();
      expect(g.state.loop.activeTask?.id).toBe(action.id);

      g.advanceLoop(startTime + 60);

      if (g.state.loop.ended) {
        deaths += 1;
        expect(g.state.loop.ended.cause).toBe("death");
        const afterLifetime = g.state.persistent.muscleMemory.lifetimeReps[taskRep] ?? 0;
        const afterBroadLifetime = g.state.persistent.muscleMemory.lifetimeReps[groupRepId] ?? 0;
        if (beforeLifetime < exactCap) {
          expect(afterLifetime).toBeGreaterThan(beforeLifetime);
          expect(afterLifetime).toBeLessThanOrEqual(exactCap);
          expect(g.summary?.muscleMemory.perAction.some((row) => row.repId === taskRep)).toBe(true);
        } else {
          expect(afterLifetime).toBe(beforeLifetime);
          expect(g.summary?.muscleMemory.perAction.some((row) => row.repId === taskRep)).toBe(false);
        }
        expect(afterBroadLifetime).toBeGreaterThan(beforeBroadLifetime);

        previousStartTime = startTime;
        g.beginNextLoop();
        skipDialogue(g);
        continue;
      }

      expect(g.state.loop.worldState.sentry_down).toBe(true);
      expect(g.state.loop.worldState.path_open).toBe(true);
      break;
    }

    // Slice-8's accepted progression seed is fatal / fatal / narrow completion.
    expect(deaths).toBe(2);
    expect(g.state.loop.worldState.sentry_down).toBe(true);
    expect(actionMasteryBreakdown(g.state, g.content, action, method).totalSpeed).toBeGreaterThan(3);
  });

  it("combines fast task familiarity with slower shared group familiarity", () => {
    const g = veteranTestGame();
    const action = g.content.actions.act_search_hollow_herbs;
    const method = action.methods[0];
    const noviceTime = effectiveActionTimeSec(g.state, g.content, action, method);
    const noviceSpeed = actionSpeedMultiplier(g.state, g.content, action, method);
    const novice = actionMasteryBreakdown(g.state, g.content, action, method);

    g.state.loop.repsThisLoop[novice.taskRepId] = 5;
    if (novice.groupRepId) g.state.loop.repsThisLoop[novice.groupRepId] = 1;

    const practicedTime = effectiveActionTimeSec(g.state, g.content, action, method);
    const practicedSpeed = actionSpeedMultiplier(g.state, g.content, action, method);
    const practiced = actionMasteryBreakdown(g.state, g.content, action, method);

    expect(noviceSpeed).toBeCloseTo(1, 5);
    expect(practicedTime).toBeLessThan(noviceTime);
    expect(practicedSpeed).toBeGreaterThan(noviceSpeed);
    expect(practiced.taskSpeed).toBeGreaterThan(practiced.groupSpeed);
    expect(g.state.persistent.muscleMemory.points.eq(0)).toBe(true);
  });

  it("shares gathering familiarity across different gather tasks without sharing exact-task familiarity", () => {
    const g = veteranTestGame();
    const herbs = g.content.actions.act_gather_hedgerow_herbs;
    const wood = g.content.actions.act_gather_windfall_wood;
    const hm = herbs.methods[0];
    const wm = wood.methods[0];

    const herbMastery = actionMasteryBreakdown(g.state, g.content, herbs, hm);
    const woodMastery = actionMasteryBreakdown(g.state, g.content, wood, wm);
    expect(herbMastery.groupId).toBe("gathering");
    expect(woodMastery.groupId).toBe("gathering");
    expect(herbMastery.taskRepId).not.toBe(woodMastery.taskRepId);

    g.state.loop.repsThisLoop[herbMastery.taskRepId] = 8;
    g.state.loop.repsThisLoop[groupPracticeRepId("gathering")] = 2;

    const trainedHerbs = actionMasteryBreakdown(g.state, g.content, herbs, hm);
    const helpedWood = actionMasteryBreakdown(g.state, g.content, wood, wm);
    expect(trainedHerbs.taskSpeed).toBeGreaterThan(helpedWood.taskSpeed);
    expect(helpedWood.groupSpeed).toBeGreaterThan(1);
  });

  it("learns local travel familiarity automatically without speeding unseen areas equally", () => {
    const g = veteranTestGame();
    g.state.loop.worldState.path_open = true;
    const base = 900;
    const origin = "amulet_hollow";
    const hollowRep = travelPracticeRepId(origin);
    const before = effectiveTravelTimeSec(g.state, g.content, base, origin);
    const unseenForestBefore = travelSpeedMultiplier(g.state, g.content, "forest_path");

    expect(g.travelTo("forest_path")).toBe(true);
    g.advanceLoop(before + 1);
    expect(g.state.loop.currentRegionId).toBe("forest_path");
    expect(g.state.loop.repsThisLoop[hollowRep]).toBe(1);

    const after = effectiveTravelTimeSec(g.state, g.content, base, origin);
    expect(after).toBeLessThan(before);
    expect(travelSpeedMultiplier(g.state, g.content, origin)).toBeGreaterThan(1);
    expect(travelSpeedMultiplier(g.state, g.content, origin)).toBeGreaterThan(
      travelSpeedMultiplier(g.state, g.content, "forest_path")
    );
    expect(travelSpeedMultiplier(g.state, g.content, "forest_path")).toBeGreaterThanOrEqual(unseenForestBefore);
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

    // The amulet is a loop device, not a tutor. That used to be enforced by
    // stripping one event's effects at load time; the event is gone, so assert
    // the property itself — walk the resolved content for anything at all that
    // claims to teach the school, and expect only the manual on Sema's shelf.
    const flag = "school_manaControl_known";
    const setters: string[] = [];
    for (const event of g.content.storyEvents) {
      if (event.effects.some((e) => e.type === "setFlag" && e.flag === flag)) setters.push(event.id);
    }
    for (const dialogue of Object.values(g.content.dialogues)) {
      for (const line of dialogue.lines) {
        for (const choice of line.choices ?? []) {
          if ((choice.effects ?? []).some((e) => e.type === "setFlag" && e.flag === flag)) {
            setters.push(`${dialogue.id}/"${choice.text}"`);
          }
        }
      }
    }
    for (const action of Object.values(g.content.actions)) {
      for (const method of action.methods) {
        if ((method.grants ?? []).some((gr) => gr.type === "setFlag" && gr.flag === flag)) {
          setters.push(`${action.id}/${method.id}`);
        }
      }
    }
    expect(setters).toEqual(["act_sema_reference_scrolls/m_learn_manaControl_tier_1", "act_scroll_manaControl_trial/m_scroll_manaControl_trial"]);
  });

  it("requires a real book/tutor source before a school can be practiced", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";
    readEvocationFoundation(g);

    expect(g.performAction("act_sema_reference_scrolls", "m_learn_evocation_tier_1")).toBe(true);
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
    readEvocationFoundation(g);
    expect(g.performAction("act_sema_reference_scrolls", "m_learn_evocation_tier_2")).toBe(true);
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

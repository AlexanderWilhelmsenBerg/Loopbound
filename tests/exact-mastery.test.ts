import { describe, expect, it } from "vitest";
import type { ActionDef } from "../src/model/content";
import {
  actionMasteryBreakdown,
  clampExactPracticeGain,
  effectiveExactReps,
  exactFamiliarityComplete,
  exactPracticeReps,
  masteryCurveSpeed,
  practiceReps,
  travelPracticeRepId,
  travelSpeedMultiplier,
  TRAVEL_GROUP_REP,
} from "../src/engine/modifiers";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import { newTestGame, veteranTestGame } from "./helpers";

function installGrantProbe(g: ReturnType<typeof veteranTestGame>): ActionDef {
  const action: ActionDef = {
    id: "test_exact_authored_grant",
    displayName: "Practice an exact grant",
    regionId: g.state.loop.currentRegionId,
    repeatable: true,
    taskMasteryId: "authored_target",
    taskRepGain: 0,
    groupRepGain: 0,
    category: "Utility",
    exertion: "None",
    persistence: ["persistentMastery"],
    methods: [
      {
        id: "test_exact_authored_grant_method",
        label: "Practice",
        primaryStat: "none",
        animationCategory: "utility",
        baseTimeCostSec: 10,
        grants: [
          { type: "muscleMemoryReps", repId: "rep_task_authored_target", amount: 5 },
          { type: "muscleMemoryReps", repId: "rep_foraging", amount: 5 },
        ],
      },
    ],
  };
  g.content.actions[action.id] = action;
  return action;
}

describe("Slice 3 finite exact Mastery", () => {
  it("clamps fractional exact gain at the literal endpoint while leaving broad/legacy awards unchanged", () => {
    const g = veteranTestGame();
    const curve = g.content.balance.mastery.task;
    const repId = "rep_task_fractional_probe";
    g.state.persistent.muscleMemory.lifetimeReps[repId] = curve.hardCapReps - 0.1;

    expect(clampExactPracticeGain(g.state, repId, 1, curve)).toBeCloseTo(0.1, 10);
    g.state.loop.repsThisLoop[repId] = 0.1;
    expect(clampExactPracticeGain(g.state, repId, 1, curve)).toBe(0);
    expect(exactFamiliarityComplete(g.state, repId, curve)).toBe(true);

    expect(clampExactPracticeGain(g.state, "rep_group_combat", 5, curve)).toBe(5);
    expect(clampExactPracticeGain(g.state, "rep_foraging", 5, curve)).toBe(5);
  });

  it("caps exact execution benefit for endpoint and historical over-cap raw values without touching the raw ledger", () => {
    const g = veteranTestGame();
    const action = g.content.actions.act_search_hollow_herbs;
    const method = action.methods[0];
    const curve = g.content.balance.mastery.task;
    const repId = `rep_task_${action.taskMasteryId ?? action.id}`;

    g.state.persistent.muscleMemory.lifetimeReps[repId] = curve.hardCapReps;
    const atCap = actionMasteryBreakdown(g.state, g.content, action, method).taskSpeed;
    g.state.persistent.muscleMemory.lifetimeReps[repId] = 100;
    const overCap = actionMasteryBreakdown(g.state, g.content, action, method).taskSpeed;

    expect(overCap).toBeCloseTo(atCap, 12);
    expect(practiceReps(g.state, repId)).toBe(100);
    expect(exactPracticeReps(g.state, repId, curve)).toBe(curve.hardCapReps);
    expect(effectiveExactReps(37, curve)).toBe(curve.hardCapReps);
  });

  it("clamps ordinary proportional practice at the endpoint even when the action is cancelled", () => {
    const g = veteranTestGame();
    const action = g.content.actions.act_search_hollow_herbs;
    const method = action.methods[0];
    const curve = g.content.balance.mastery.task;
    const mastery = actionMasteryBreakdown(g.state, g.content, action, method);
    const groupRepId = mastery.groupRepId!;
    g.state.flags.found_hollow_herbs = true;
    g.state.persistent.muscleMemory.lifetimeReps[mastery.taskRepId] = curve.hardCapReps - 0.05;
    const broadBefore = practiceReps(g.state, groupRepId);

    expect(g.performAction(action.id, method.id)).toBe(true);
    const partialDuration = g.state.loop.activeTask!.totalLoopSec * 0.25;
    g.advanceLoop(partialDuration);

    expect(exactPracticeReps(g.state, mastery.taskRepId, curve)).toBeCloseTo(curve.hardCapReps, 10);
    expect(g.state.loop.repsThisLoop[mastery.taskRepId]).toBeCloseTo(0.05, 10);
    expect(practiceReps(g.state, groupRepId)).toBeGreaterThan(broadBefore);

    g.cancelTask();
    expect(g.state.loop.activeTask).toBeNull();
    const broadAfterCancel = practiceReps(g.state, groupRepId);

    expect(g.performAction(action.id, method.id)).toBe(true);
    g.advanceLoop(Math.min(30, g.state.loop.activeTask!.remainingLoopSec / 2));
    expect(exactPracticeReps(g.state, mastery.taskRepId, curve)).toBeCloseTo(curve.hardCapReps, 10);
    expect(g.state.loop.repsThisLoop[mastery.taskRepId]).toBeCloseTo(0.05, 10);
    expect(practiceReps(g.state, groupRepId)).toBeGreaterThan(broadAfterCancel);
  });

  it("clamps authored exact muscleMemoryReps grants but preserves non-exact authored grants", () => {
    const g = veteranTestGame();
    const curve = g.content.balance.mastery.task;
    const action = installGrantProbe(g);
    g.state.persistent.muscleMemory.lifetimeReps.rep_task_authored_target = curve.hardCapReps - 1;

    expect(g.performAction(action.id, action.methods[0].id)).toBe(true);
    g.advanceLoop(30);
    expect(g.state.loop.repsThisLoop.rep_task_authored_target).toBeCloseTo(1, 10);
    expect(g.state.loop.repsThisLoop.rep_foraging).toBe(5);

    expect(g.performAction(action.id, action.methods[0].id)).toBe(true);
    g.advanceLoop(30);
    expect(g.state.loop.repsThisLoop.rep_task_authored_target).toBeCloseTo(1, 10);
    expect(g.state.loop.repsThisLoop.rep_foraging).toBe(10);
  });

  it("keeps sentry exact familiarity finite while the physical fight and broad Combat practice remain repeatable", () => {
    const g = veteranTestGame();
    const action = g.content.actions.act_fight_bandit_sentry;
    const method = action.methods.find((candidate) => candidate.id === "method_sword")!;
    const curve = g.content.balance.mastery.task;
    const before = actionMasteryBreakdown(g.state, g.content, action, method);
    g.state.persistent.muscleMemory.lifetimeReps[before.taskRepId] = curve.hardCapReps;
    const exactSpeed = actionMasteryBreakdown(g.state, g.content, action, method).taskSpeed;
    g.state.loop.worldState.has_sword = true;

    expect(g.performAction(action.id, method.id)).toBe(true);
    g.advanceLoop(30);

    const after = actionMasteryBreakdown(g.state, g.content, action, method);
    expect(practiceReps(g.state, before.taskRepId)).toBe(curve.hardCapReps);
    expect(after.taskSpeed).toBeCloseTo(exactSpeed, 12);
    expect(after.groupRepId).toBe("rep_group_combat");
    expect(after.groupReps).toBeGreaterThan(0);
    expect(g.state.loop.activeTask?.id).toBe(action.id);

    g.voluntaryReset();
    g.beginNextLoop();
    expect(exactPracticeReps(g.state, before.taskRepId, curve)).toBe(curve.hardCapReps);
    expect(g.state.loop.worldState.sentry_down).not.toBe(true);
    g.state.loop.worldState.has_sword = true;
    expect(g.performAction(action.id, method.id)).toBe(true);
  });

  it("clamps eligible offline exact practice while broad practice continues", () => {
    const g = veteranTestGame();
    const action = g.content.actions.act_search_hollow_herbs;
    const method = action.methods[0];
    const mastery = actionMasteryBreakdown(g.state, g.content, action, method);
    g.state.flags.found_hollow_herbs = true;
    g.state.persistent.muscleMemory.lifetimeReps[mastery.taskRepId] = g.content.balance.mastery.task.hardCapReps - 0.05;

    expect(g.performAction(action.id, method.id)).toBe(true);
    g.state.meta.lastSeenAt = Date.now() - 20_000;
    g.applyOfflineProgress();

    expect(exactPracticeReps(g.state, mastery.taskRepId, g.content.balance.mastery.task)).toBeCloseTo(
      g.content.balance.mastery.task.hardCapReps,
      10,
    );
    expect(g.state.loop.repsThisLoop[mastery.taskRepId]).toBeCloseTo(0.05, 10);
    expect(g.state.loop.repsThisLoop[mastery.groupRepId!]).toBeGreaterThan(0);
  });

  it("gives Hollow local travel a literal endpoint while broad Travel continues independently", () => {
    const g = veteranTestGame();
    const curve = g.content.balance.mastery.task;
    const local = travelPracticeRepId("amulet_hollow");
    g.state.persistent.muscleMemory.lifetimeReps[local] = curve.hardCapReps - 0.1;
    g.state.loop.worldState.path_open = true;
    g.state.loop.worldState.sentry_down = true;
    g.state.loop.worldState.sentry_hunt_active = false;

    expect(g.travelTo("forest_path")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec + 1);
    expect(g.state.loop.currentRegionId).toBe("forest_path");
    expect(g.state.loop.repsThisLoop[local]).toBeCloseTo(0.1, 10);
    expect(g.state.loop.repsThisLoop[TRAVEL_GROUP_REP]).toBeGreaterThan(0);

    g.voluntaryReset();
    g.beginNextLoop();
    g.state.loop.worldState.path_open = true;
    g.state.loop.worldState.sentry_down = true;
    g.state.loop.worldState.sentry_hunt_active = false;
    const broadBefore = practiceReps(g.state, TRAVEL_GROUP_REP);
    const localSpeedAtCap = masteryCurveSpeed(exactPracticeReps(g.state, local, curve), curve);

    expect(g.travelTo("forest_path")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec + 1);
    expect(g.state.loop.repsThisLoop[local] ?? 0).toBe(0);
    expect(practiceReps(g.state, TRAVEL_GROUP_REP)).toBeGreaterThan(broadBefore);

    g.state.persistent.muscleMemory.lifetimeReps[local] = 50;
    expect(masteryCurveSpeed(exactPracticeReps(g.state, local, curve), curve)).toBeCloseTo(localSpeedAtCap, 12);
    expect(travelSpeedMultiplier(g.state, g.content, "amulet_hollow")).toBeGreaterThan(localSpeedAtCap);
  });

  it("derives completion without discovering knowledge or mutating story state", () => {
    const g = newTestGame();
    const repId = "rep_travel_amulet_hollow";
    const curve = g.content.balance.mastery.task;
    g.state.persistent.muscleMemory.lifetimeReps[repId] = curve.hardCapReps;
    const flagsBefore = JSON.stringify(g.state.flags);
    const unlocksBefore = JSON.stringify(g.state.persistent.unlockedRegions);

    expect(exactFamiliarityComplete(g.state, repId, curve)).toBe(true);
    expect(JSON.stringify(g.state.flags)).toBe(flagsBefore);
    expect(JSON.stringify(g.state.persistent.unlockedRegions)).toBe(unlocksBefore);
  });

  it("round-trips historical over-cap exact ledgers unchanged while resolving them mechanically at the endpoint", () => {
    const g = veteranTestGame();
    const repId = "rep_task_old_save_probe";
    g.state.persistent.muscleMemory.lifetimeReps[repId] = 37;

    const restored = deserializeGameState(serializeGameState(g.state));
    expect(restored.persistent.muscleMemory.lifetimeReps[repId]).toBe(37);
    expect(exactPracticeReps(restored, repId, g.content.balance.mastery.task)).toBe(
      g.content.balance.mastery.task.hardCapReps,
    );
    expect(clampExactPracticeGain(restored, repId, 1, g.content.balance.mastery.task)).toBe(0);
  });

  it.each([undefined, "12", Number.NaN, Number.POSITIVE_INFINITY, 0, -1])(
    "rejects invalid editable task hardCapReps %s",
    (value) => {
      const g = newTestGame();
      const edited = cloneContent(g.content) as any;
      if (value === undefined) delete edited.balance.mastery.task.hardCapReps;
      else edited.balance.mastery.task.hardCapReps = value;
      expect(() => validateEditableContent(edited)).toThrow(/hardCapReps/);
    },
  );

  it("preserves the exact hard cap through editable-content cloning", () => {
    const g = newTestGame();
    const cloned = cloneContent(g.content);
    expect(cloned.balance.mastery.task.hardCapReps).toBe(g.content.balance.mastery.task.hardCapReps);
    expect(validateEditableContent(cloned).balance.mastery.task.hardCapReps).toBe(
      g.content.balance.mastery.task.hardCapReps,
    );
  });
});

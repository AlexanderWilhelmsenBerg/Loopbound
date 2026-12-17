import { describe, expect, it } from "vitest";
import { compoundActions } from "../src/content/compoundActions";
import { effectiveActionTimeSec } from "../src/engine/modifiers";
import { skipDialogue, veteranTestGame } from "./helpers";

const compound = compoundActions[0];
const { preparation, finish } = compound;

function fixture(familiar = true) {
  const g = veteranTestGame();
  g.state.flags.known_old_campsite_sword = true;
  if (familiar) {
    g.state.persistent.muscleMemory.lifetimeReps.rep_task_act_fight_bandit_sentry = 12;
    g.state.persistent.muscleMemory.lifetimeReps.rep_group_combat = 12;
  }
  return g;
}

function complete(g: ReturnType<typeof fixture>) {
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec + 0.001);
  skipDialogue(g);
}

function nextLoop(g: ReturnType<typeof fixture>) {
  if (!g.state.loop.ended) g.voluntaryReset();
  g.beginNextLoop();
  skipDialogue(g);
}

function win(g: ReturnType<typeof fixture>) {
  expect(g.performAction(preparation.actionId, preparation.methodId)).toBe(true);
  complete(g);
  expect(g.performAction(finish.actionId, finish.methodId)).toBe(true);
  expect(g.state.loop.activeTask!.totalLoopSec).toBeLessThanOrEqual(finish.maximumSec);
  complete(g);
  expect(g.state.loop.ended).toBeNull();
  expect(g.state.loop.worldState.sentry_down).toBe(true);
  nextLoop(g);
}

describe("the learned Hollow sword sequence", () => {
  it("requires three fast sword wins and starts both normal actions through one command", () => {
    const g = fixture();
    for (let wins = 0; wins < finish.requiredFinishes; wins++) {
      expect(g.availableCompoundActions()).toEqual([]);
      expect(g.performCompoundAction(compound.id)).toBe(false);
      win(g);
    }
    const [plan] = g.availableCompoundActions();
    const pickup = g.content.actions[preparation.actionId];
    const manualPickupSec = effectiveActionTimeSec(g.state, g.content, pickup, pickup.methods[0]);
    expect(plan.preparationSec).toBeCloseTo(manualPickupSec * preparation.timeFactor);
    expect(g.performCompoundAction(compound.id)).toBe(true);
    expect(g.state.loop.worldState.has_sword).not.toBe(true);
    complete(g);
    expect(g.state.loop.worldState.has_sword).toBe(true);
    expect(g.state.loop.worldState.sentry_down).not.toBe(true);
    expect(g.state.loop.activeTask).toMatchObject({
      id: finish.actionId, methodId: finish.methodId, totalLoopSec: plan.finishSec,
    });
    const beforeHealth = g.state.loop.health;
    complete(g);
    expect(g.state.loop.health).toBeLessThan(beforeHealth);
    expect(g.state.loop.worldState.path_open).toBe(true);
    expect(g.availableCompoundActions()).toEqual([]);
    nextLoop(g);
    expect(g.state.loop.worldState.has_sword).not.toBe(true);
    expect(g.state.loop.worldState.sentry_down).not.toBe(true);
    expect(g.availableCompoundActions()[0]?.id).toBe(compound.id);
  });

  it("keeps the sword phase cancellable and resumes a saved sequence without bypassing a lethal fight", () => {
    const g = fixture();
    for (let wins = 0; wins < finish.requiredFinishes; wins++) win(g);
    expect(g.performCompoundAction(compound.id)).toBe(true);
    g.advanceLoop(5);
    g.cancelTask();
    expect(g.state.loop.worldState.has_sword).not.toBe(true);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.performCompoundAction(compound.id)).toBe(true);
    g.advanceLoop(5);
    expect(g.importSave(g.exportSave())).toBe(true);
    complete(g);
    expect(g.state.loop.activeTask?.id).toBe(finish.actionId);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.activeTask?.id).toBe(finish.actionId);
    g.state.loop.health = 1;
    complete(g);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.loop.worldState.has_sword).toBe(true);
    expect(g.state.loop.worldState.path_open).not.toBe(true);
  });

  it("leaves the sword in the roots when the sentry reaches the cache at the exact pickup time", () => {
    const g = fixture();
    for (let wins = 0; wins < finish.requiredFinishes; wins++) win(g);
    const [plan] = g.availableCompoundActions();
    g.state.loop.worldState["engine:scheduledBoundary:hollow_sentry_first_search"] = plan.preparationSec;
    expect(g.performCompoundAction(compound.id)).toBe(true);
    complete(g);
    expect(g.state.loop.ended?.headline).toContain("unarmed");
    expect(g.state.loop.worldState.has_sword).not.toBe(true);
    expect(g.state.loop.worldState.sentry_down).not.toBe(true);
  });

  it("disregards fatal and slow attempts and starts old saves without inferred wins", () => {
    const g = fixture(false);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.performAction(preparation.actionId)).toBe(true);
    complete(g);
    expect(g.performAction(finish.actionId, finish.methodId)).toBe(true);
    expect(g.state.loop.activeTask!.totalLoopSec).toBeGreaterThan(finish.maximumSec);
    const remaining = g.state.loop.activeTask!.remainingLoopSec;
    for (let elapsed = 0; elapsed < remaining && !g.state.loop.ended; elapsed += 600) {
      g.state.loop.health = 100;
      g.advanceLoop(Math.min(600, remaining - elapsed) + 0.001);
    }
    skipDialogue(g);
    expect(g.state.loop.worldState.sentry_down).toBe(true);
    nextLoop(g);
    g.state.persistent.muscleMemory.lifetimeReps.rep_task_act_fight_bandit_sentry = 12;
    g.state.persistent.muscleMemory.lifetimeReps.rep_group_combat = 12;
    expect(g.performAction(preparation.actionId)).toBe(true);
    complete(g);
    expect(g.performAction(finish.actionId, finish.methodId)).toBe(true);
    g.state.loop.health = 1;
    complete(g);
    expect(g.state.loop.ended?.cause).toBe("death");
    nextLoop(g);
    for (let wins = 1; wins < finish.requiredFinishes; wins++) win(g);
    expect(g.performCompoundAction(compound.id)).toBe(false);
  });
});

describe("the learned Hollow stealth sequence", () => {
  it("earns a separate three-pass route and keeps both plans available without inferring sword wins", () => {
    const g = fixture();
    const stealth = compoundActions[1];
    g.state.flags.skill_shadowstep_known = true;
    g.state.persistent.journal.topics.push("poi_hollow_west_watch");
    for (let i = 0; i < 3; i++) {
      expect(g.performCompoundAction(stealth.id)).toBe(false);
      expect(g.performAction(finish.actionId, stealth.finish.methodId)).toBe(true);
      complete(g);
      expect(g.state.loop.worldState.sentry_slipped).toBe(true);
      expect(g.state.loop.worldState.has_sword).not.toBe(true);
      nextLoop(g);
    }
    expect(g.availableCompoundActions().map(p => p.id)).toEqual([stealth.id]);
    for (let i = 0; i < 3; i++) win(g);
    expect(g.availableCompoundActions().map(p => p.id)).toEqual([compound.id, stealth.id]);
    expect(g.performCompoundAction(stealth.id)).toBe(true);
    complete(g);
    expect(g.state.loop.activeTask?.methodId).toBe(stealth.finish.methodId);
    expect(g.state.loop.worldState.has_sword).toBe(true);
    expect(g.importSave(g.exportSave())).toBe(true);
    complete(g);
    expect(g.state.loop.worldState).toMatchObject({ sentry_slipped: true, path_open: true, has_sword: true });
    expect(g.state.loop.health).toBe(100);
    nextLoop(g);
    delete g.state.flags.skill_shadowstep_known;
    expect(g.performCompoundAction(stealth.id)).toBe(false);
  });
});

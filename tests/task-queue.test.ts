import { describe, expect, it } from "vitest";
import { D } from "../src/engine/num";
import { skipDialogue, veteranTestGame } from "./helpers";

const water = "act_fill_water_at_hollow_spring";
const fill = "method_fill_water_at_hollow_spring";
const training = "act_train_swordplay";
const drill = "m_drill";

function fixture() {
  const g = veteranTestGame();
  g.state.flags.bandit_wall_cleared = true;
  g.state.loop.worldState.has_sword = true;
  g.state.persistent.journal.topics.push("poi_hollow_spring");
  g.state.loop.resources.water_portion = D(0);
  return g;
}

describe("local action queue", () => {
  it("repeats the selected method then starts a different action, including after a save", () => {
    const g = fixture();
    expect(g.performAction(water, fill)).toBe(true);
    expect(g.queueAction(water, fill, 2)).toBe(true);
    expect(g.queueAction(training, drill)).toBe(true);
    expect(g.queueAction(water, fill, 5)).toBe(true);
    g.removeQueuedAction(2);
    expect(g.queuedCount()).toBe(3);
    expect(g.importSave(g.exportSave())).toBe(true);
    for (let i = 1; i <= 3; i++) {
      const current = g.state.loop.activeTask!;
      expect(current.methodId).toBe(fill);
      if (i > 1) expect(current.totalLoopSec).toBeLessThan(300);
      g.advanceLoop(current.remainingLoopSec);
      expect(g.state.loop.resources.water_portion.toNumber()).toBe(i * 2);
    }
    expect(g.state.loop.activeTask?.methodId).toBe(drill);
    expect(g.queuedCount()).toBe(0);
    g.advanceLoop(700);
    expect(g.state.loop.activeTask).toBeNull();
    const time = g.state.loop.inLoopClockSec;
    g.advanceLoop(500);
    expect(g.state.loop.inLoopClockSec).toBe(time);
  });

  it("checks costs at each start, stops at the first blocked step and never pays up front", () => {
    const g = fixture();
    g.content.actions[training].methods[0].costs = [{ resourceId: "water_portion", amount: 2 }];
    g.performAction(water, fill);
    expect(g.queueAction(training, drill, 2)).toBe(true);
    expect(g.queueAction(water, fill)).toBe(true);
    expect(g.state.loop.resources.water_portion.toNumber()).toBe(0);
    g.advanceLoop(300);
    expect(g.state.loop.activeTask?.methodId).toBe(drill);
    expect(g.state.loop.resources.water_portion.toNumber()).toBe(0);
    g.advanceLoop(1000);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.queuedCount()).toBe(0);
    expect(g.state.loop.inLoopClockSec).toBe(900);
    expect(g.state.loop.log.some(e => e.text.includes("Queue stopped"))).toBe(true);
  });

  it("does not start a queued task offline or replay it after cancellation, interruption or death", () => {
    const g = fixture();
    g.performAction(water, fill);
    expect(g.queueAction(training, drill)).toBe(true);
    g.state.meta.lastSeenAt = Date.now() - 30000;
    g.applyOfflineProgress();
    expect(g.state.loop.activeTask?.remainingLoopSec).toBe(0);
    expect(g.queuedCount()).toBe(1);
    g.advanceLoop(1);
    expect(g.state.loop.activeTask?.methodId).toBe(drill);
    expect(g.queueAction(training, drill, 5)).toBe(true);
    g.cancelTask();
    expect(g.queuedCount()).toBe(0);
    g.performAction(water, fill);
    g.queueAction(training, drill);
    g.state.loop.actionQueue[0].methodId = "removed_in_new_build";
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.queuedCount()).toBe(0);
    expect(g.state.loop.activeTask?.id).toBe(water);
    g.cancelTask();
    expect(g.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    expect(g.queueAction(water, fill)).toBe(true);
    g.state.loop.health = 1;
    g.advanceLoop(200);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.queuedCount()).toBe(0);
    g.beginNextLoop();
    skipDialogue(g);
    expect(g.queuedCount()).toBe(0);
  });

  it("rejects unknown, hidden and malformed requests and keeps clearing separate from stopping", () => {
    const g = fixture();
    expect(g.queueAction(water, fill)).toBe(false);
    g.performAction(water, fill);
    for (const count of [-1, 0, 1.1, NaN, Infinity, 100]) expect(g.queueAction(water, fill, count)).toBe(false);
    expect(g.queueAction(training, "unknown")).toBe(false);
    expect(g.queueAction("act_fight_bandit_sentry", "method_slip_past")).toBe(false);
    expect(g.queueAction("act_practice_watch_swordplay", "m_watch_sword_drill")).toBe(false);
    g.queueAction(water, fill, 5);
    g.clearQueue();
    expect(g.queuedCount()).toBe(0);
    expect(g.state.loop.activeTask?.id).toBe(water);
  });
});

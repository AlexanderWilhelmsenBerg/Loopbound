import { describe, expect, it } from "vitest";
import { BANDIT_RAID_ACTION, BANDIT_WATCH_TOPIC, campWatchForecast, fitsCampWatchWindow } from "../src/engine/campWatch";
import { effectiveActionTimeSec } from "../src/engine/modifiers";
import { skipDialogue, veteranTestGame } from "./helpers";

function setClock(g: ReturnType<typeof veteranTestGame>, sec: number) {
  g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = sec;
}

describe("Optional camp watch timing", () => {
  it("learns the exact gap through a separate observation, including after an old save import", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "forest_path";
    g.state.persistent.journal.topics.push("topic_bandit_movements");
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(campWatchForecast(g.state)).toBeNull();
    expect(g.performAction("act_watch_camp_relief")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.state.persistent.journal.topics).toContain(BANDIT_WATCH_TOPIC);
    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    expect(campWatchForecast(g.state)).toContain("opens in 10m");
    expect(g.state.flags.camp_patrol_approach_known).not.toBe(true);
    g.state.loop.currentRegionId = "forest_path";
    expect(g.performAction("act_watch_camp_relief")).toBe(false);
  });

  it("uses half-open recurring windows and requires finishing before the close", () => {
    expect(fitsCampWatchWindow(599, 1200)).toBe(false);
    expect(fitsCampWatchWindow(600, 1799)).toBe(true);
    expect(fitsCampWatchWindow(600, 1800)).toBe(false);
    expect(fitsCampWatchWindow(1800, 1801)).toBe(false);
    expect(fitsCampWatchWindow(4200, 5399)).toBe(true);
  });

  it("gates only the raid, and a missed window leaves camp investigation available", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "bandit_camp";
    g.state.loop.worldState.camp_infiltrated = true;
    g.state.persistent.journal.topics.push("topic_bandit_movements");
    setClock(g, 600);
    expect(g.performAction(BANDIT_RAID_ACTION)).toBe(false);
    g.state.persistent.journal.topics.push(BANDIT_WATCH_TOPIC);
    const action = g.content.actions[BANDIT_RAID_ACTION];
    const duration = effectiveActionTimeSec(g.state, g.content, action, action.methods[0]);
    setClock(g, 1800 - duration);
    expect(g.performAction(BANDIT_RAID_ACTION)).toBe(false);
    expect(g.performAction("act_eavesdrop_camp")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    setClock(g, 4200);
    expect(g.performAction(BANDIT_RAID_ACTION)).toBe(true);
    const gold = g.state.loop.resources.gold.toNumber();
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.state.loop.resources.gold.toNumber()).toBe(gold + 25);
    expect(g.performAction(BANDIT_RAID_ACTION)).toBe(false);
  });

  it("does not pay out an old or interrupted imported raid that crossed the close", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "bandit_camp";
    g.state.loop.worldState.camp_infiltrated = true;
    g.state.persistent.journal.topics.push(BANDIT_WATCH_TOPIC);
    setClock(g, 600);
    expect(g.performAction(BANDIT_RAID_ACTION)).toBe(true);
    const task = g.state.loop.activeTask!;
    setClock(g, 1800 - task.remainingLoopSec);
    const gold = g.state.loop.resources.gold.toNumber();
    expect(g.importSave(g.exportSave())).toBe(true);
    g.advanceLoop(task.remainingLoopSec);
    expect(g.state.loop.resources.gold.toNumber()).toBe(gold);
    expect(g.actionDoneThisLoop(BANDIT_RAID_ACTION)).toBe(false);
  });
});

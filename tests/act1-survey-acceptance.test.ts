import { describe, expect, it, vi } from "vitest";
import { createLoopState } from "../src/engine/LoopManager";
import { effectiveActionTimeSec, explorationActionId, explorationProgress } from "../src/engine/modifiers";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import { skipDialogue, veteranTestGame } from "./helpers";

const REGION = "amulet_hollow";
const ACTION = explorationActionId(REGION);

function fixture(progress = 0) {
  const g = veteranTestGame();
  g.state.flags.bandit_wall_cleared = true;
  g.state.persistent.progress.explore_amulet_hollow = progress;
  return g;
}

describe("Act-1 survey acceptance repairs", () => {
  it("resumes the original allotment and duration across repeated cancellation and save/load", () => {
    const g = fixture();
    const action = g.content.actions[ACTION];
    const originalDuration = effectiveActionTimeSec(g.state, g.content, action, action.methods[0]);
    expect(g.performAction(ACTION)).toBe(true);
    expect(originalDuration).toBe(2400);
    let spent = 0;
    for (const fraction of [1 / 3, 0.5, 0.999, 0.999]) {
      const step = g.state.loop.activeTask!.remainingLoopSec * fraction;
      g.advanceLoop(step);
      spent += step;
      g.cancelTask();
      g.state = deserializeGameState(serializeGameState(g.state));
      expect(g.state.loop.sweepsThisLoop[REGION] ?? 0).toBe(0);
      expect(explorationProgress(g.state, REGION)).toBeLessThan(10);
      expect(effectiveActionTimeSec(g.state, g.content, action, action.methods[0]))
        .toBeCloseTo(originalDuration - spent, 6);
      expect(g.performAction(ACTION)).toBe(true);
      expect(g.state.loop.activeTask!.totalLoopSec).toBe(originalDuration);
    }
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(explorationProgress(g.state, REGION)).toBeCloseTo(10, 8);
    expect(g.state.loop.sweepsThisLoop[REGION]).toBe(1);
    expect(g.state.loop.surveyAttempts[REGION]).toBeUndefined();
    expect(effectiveActionTimeSec(g.state, g.content, action, action.methods[0]))
      .toBeGreaterThan(originalDuration);
  });

  it("keeps the reservation through authored interruption and physical travel", () => {
    const g = fixture();
    g.content.storyEvents.push({
      id: "test_survey_interruption", trigger: { type: "inLoopBoundary", sec: 600 },
      effects: [{ type: "interruptActiveTask" }],
    });
    expect(g.performAction(ACTION)).toBe(true);
    g.advanceLoop(600);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.surveyAttempts[REGION].remainingLoopSec).toBe(1800);
    g.state.loop.worldState.path_open = true;
    expect(g.travelTo("forest_path")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    expect(g.travelTo(REGION)).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    expect(g.performAction(ACTION)).toBe(true);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBe(1800);
    g.advanceLoop(1800);
    expect(explorationProgress(g.state, REGION)).toBeCloseTo(10, 8);
    expect(g.state.loop.sweepsThisLoop[REGION]).toBe(1);
  });

  it("clears physical reservations on reset while retaining partial survey knowledge", () => {
    const g = fixture();
    expect(g.performAction(ACTION)).toBe(true);
    g.advanceLoop(600);
    g.cancelTask();
    const earned = explorationProgress(g.state, REGION);
    expect(g.state.loop.surveyAttempts[REGION]).toBeDefined();
    g.voluntaryReset();
    g.beginNextLoop();
    expect(g.state.loop.surveyAttempts).toEqual({});
    expect(explorationProgress(g.state, REGION)).toBe(earned);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(48 * 3600);
  });

  it.each(["catastrophe", "health", "interruption"] as const)(
    "withholds the final survey milestone at an exact %s boundary",
    (boundary) => {
      const g = fixture(90);
      const action = g.content.actions[ACTION];
      const duration = effectiveActionTimeSec(g.state, g.content, action, action.methods[0]);
      if (boundary === "catastrophe") {
        g.state.loop.inLoopClockSec = g.state.loop.doomClock.totalDurationSec - duration;
        g.state.loop.doomClock.elapsedSec = g.state.loop.inLoopClockSec;
      } else if (boundary === "health") {
        action.methods[0].danger = { healthDamagePerHour: 60, disclosure: "known" };
        g.state.loop.health = duration / 60;
      } else {
        g.content.storyEvents.push({
          id: "test_final_survey_interruption", trigger: { type: "inLoopBoundary", sec: duration },
          effects: [{ type: "interruptActiveTask" }],
        });
      }
      expect(g.performAction(ACTION)).toBe(true);
      g.advanceLoop(duration);
      expect(explorationProgress(g.state, REGION)).toBeGreaterThan(99);
      expect(explorationProgress(g.state, REGION)).toBeLessThan(100);
      expect(g.state.persistent.progress.milestone_poi_hollow_surveyed).toBeUndefined();
      expect(g.state.flags.explored_amulet_hollow).toBeFalsy();
      expect(g.state.loop.sweepsThisLoop[REGION] ?? 0).toBe(0);
      if (boundary !== "interruption") expect(g.state.loop.ended).not.toBeNull();
    },
  );

  it("snapshots a legacy final sweep's missing allotment once and retains it on save/load", () => {
    const g = fixture(90);
    expect(g.performAction(ACTION)).toBe(true);
    const raw = JSON.parse(serializeGameState(g.state));
    delete raw.loop.activeTask.workGainUnits;
    delete raw.loop.surveyAttempts;
    g.state = deserializeGameState(JSON.stringify(raw));
    const duration = g.state.loop.activeTask!.totalLoopSec;
    g.advanceLoop(duration / 2);
    expect(explorationProgress(g.state, REGION)).toBeCloseTo(95, 8);
    expect(g.state.loop.activeTask!.workGainUnits).toBe(10);
    g.state = deserializeGameState(serializeGameState(g.state));
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(explorationProgress(g.state, REGION)).toBe(100);
    expect(g.state.loop.sweepsThisLoop[REGION]).toBe(1);
    expect(g.state.persistent.progress.milestone_poi_hollow_surveyed).toBe(1);
  });

  it("retains an offline survey reservation for manual continuation", () => {
    const now = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now);
    try {
      const g = fixture();
      expect(g.performAction(ACTION)).toBe(true);
      g.state.meta.lastSeenAt = now - 20_000;
      g.applyOfflineProgress();
      expect(explorationProgress(g.state, REGION)).toBeCloseTo(5, 8);
      g.cancelTask();
      g.state = deserializeGameState(serializeGameState(g.state));
      expect(g.performAction(ACTION)).toBe(true);
      expect(g.state.loop.activeTask!.remainingLoopSec).toBe(1200);
      g.advanceLoop(1200);
      expect(explorationProgress(g.state, REGION)).toBeCloseTo(10, 8);
      expect(g.state.loop.sweepsThisLoop[REGION]).toBe(1);
    } finally {
      clock.mockRestore();
    }
  });

  it("repairs missing and malformed reservation ledgers conservatively", () => {
    for (const attempts of [undefined, null, [], { amulet_hollow: {} }]) {
      const g = fixture();
      const raw = JSON.parse(serializeGameState(g.state));
      raw.loop.surveyAttempts = attempts;
      g.state = deserializeGameState(JSON.stringify(raw));
      expect(g.state.loop.surveyAttempts).toEqual({});
      expect(g.performAction(ACTION)).toBe(true);
      expect(g.state.loop.activeTask!.remainingLoopSec).toBe(2400);
    }
    const g = fixture();
    expect(createLoopState(g.state, g.content, 3).surveyAttempts).toEqual({});
  });
});

import { describe, expect, it } from "vitest";
import { travelPracticeRepId, TRAVEL_GROUP_REP } from "../src/engine/modifiers";
import { skipDialogue, veteranTestGame } from "./helpers";

const forest = "forest_path";
const bellhollow = "village_bellhollow";
const witch = "witch_clearing";

type TestGame = ReturnType<typeof veteranTestGame>;

function fixture() {
  const game = veteranTestGame();
  game.state.loop.currentRegionId = forest;
  game.state.loop.worldState.path_open = true;
  Object.assign(game.state.flags, {
    bandit_wall_cleared: true,
    map_known_forest_path: true,
    map_known_village_bellhollow: true,
    map_known_witch_clearing: true,
    scroll_life_lead: true,
  });
  return game;
}

function finishLeg(game: TestGame) {
  game.advanceLoop(game.state.loop.activeTask!.remainingLoopSec);
  skipDialogue(game);
}

function leg(game: TestGame, to: string) {
  expect(game.travelTo(to), to).toBe(true);
  finishLeg(game);
  expect(game.state.loop.currentRegionId).toBe(to);
}

function learnBoth(game: TestGame) {
  for (let i = 0; i < 3; i++) {
    leg(game, bellhollow);
    leg(game, forest);
    leg(game, witch);
    if (i < 2) leg(game, forest);
  }
}

describe("familiar Act I routes", () => {
  it("unlocks only after three completed arrivals to each endpoint, not visits to the middle", () => {
    const g = fixture();
    expect(g.regionVisitCount(forest)).toBe(0);
    for (let i = 0; i < 2; i++) {
      leg(g, bellhollow);
      leg(g, forest);
      leg(g, witch);
      expect(g.travelTo(bellhollow)).toBe(false);
      leg(g, forest);
    }
    expect(g.travelTo(witch)).toBe(true);
    g.advanceLoop(1);
    g.cancelTask();
    expect(g.regionVisitCount(witch)).toBe(2);
    leg(g, witch);
    expect(g.regionVisitCount(witch)).toBe(3);
    expect(g.regionVisitCount(bellhollow)).toBe(2);
    expect(g.familiarTravelTo(bellhollow)).toBeNull();
    leg(g, forest);
    leg(g, bellhollow);
    expect(g.familiarTravelTo(witch)?.viaRegionIds).toEqual([forest]);
    expect(g.familiarTravelTo(forest)).toBeNull(); // normal adjacent travel
  });

  it("moves through each actual stop, matches manual time and exertion, and credits each leg once", () => {
    const g = fixture();
    const manual = fixture();
    learnBoth(g);
    skipDialogue(g);
    // Preserve exact aged state, including first-visit dialogue and working clock.
    manual.state = structuredState(g);
    const plan = g.familiarTravelTo(bellhollow);
    expect(plan?.viaRegionIds).toEqual([forest]);
    const clock = g.state.loop.inLoopClockSec;
    const reps = { ...g.state.loop.repsThisLoop };

    expect(g.travelTo(bellhollow)).toBe(true);
    expect(g.state.loop.currentRegionId).toBe(witch);
    expect(g.state.loop.activeTask?.id).toBe(forest);
    finishLeg(g);
    expect(g.state.loop.currentRegionId).toBe(forest);
    expect(g.state.loop.activeTask?.id).toBe(bellhollow);
    finishLeg(g);

    leg(manual, forest);
    leg(manual, bellhollow);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.currentRegionId).toBe(bellhollow);
    expect(g.state.loop.inLoopClockSec - clock).toBeCloseTo(plan!.effectiveTimeSec);
    expect(g.state.loop.inLoopClockSec).toBeCloseTo(manual.state.loop.inLoopClockSec);
    expect(g.state.loop.hydration).toBeCloseTo(manual.state.loop.hydration);
    expect(g.state.loop.satiety).toBeCloseTo(manual.state.loop.satiety);
    expect(g.state.loop.repsThisLoop).toEqual(manual.state.loop.repsThisLoop);
    expect(g.state.loop.repsThisLoop[travelPracticeRepId(witch)]).toBe(reps[travelPracticeRepId(witch)] + 1);
    expect(g.state.loop.repsThisLoop[travelPracticeRepId(forest)]).toBe(reps[travelPracticeRepId(forest)] + 1);
    expect(g.state.loop.repsThisLoop[TRAVEL_GROUP_REP]).toBeCloseTo(reps[TRAVEL_GROUP_REP] + 0.5);
  });

  it("does not expose unknown or blocked intermediary regions", () => {
    const g = fixture();
    learnBoth(g);
    delete g.state.flags.map_known_forest_path;
    expect(g.familiarTravelTo(bellhollow)).toBeNull();
    expect(g.travelTo(bellhollow)).toBe(false);
    g.state.flags.map_known_forest_path = true;
    g.state.loop.worldState.path_open = false;
    expect(g.familiarTravelTo(bellhollow)).toBeNull();
    expect(g.travelTo(bellhollow)).toBe(false);
  });

  it("settles arrival events and can stop at the next guarded departure rather than bypassing it", () => {
    const g = fixture();
    learnBoth(g);
    g.content.storyEvents.push({
      id: "test_arrive_forest",
      trigger: { type: "location", regionId: forest },
      effects: [{ type: "setLoopFlag", flag: "test_in_forest", value: true }],
    }, {
      id: "test_intercept_forest_departure",
      trigger: { type: "travelStarted", fromRegionId: forest },
      conditions: [{ type: "loopFlag", flag: "test_in_forest", equals: true }],
      effects: [{ type: "interruptActiveTask", logText: "Road closed." }],
    });
    expect(g.travelTo(bellhollow)).toBe(true);
    finishLeg(g);
    expect(g.state.loop.currentRegionId).toBe(forest);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.log.some(entry => entry.text === "Road closed.")).toBe(true);
  });

  it("restores a planned journey from the active leg and drops it on cancellation or reset", () => {
    const g = fixture();
    learnBoth(g);
    expect(g.travelTo(bellhollow)).toBe(true);
    g.advanceLoop(10);
    const other = fixture();
    expect(other.importSave(g.exportSave())).toBe(true);
    expect(other.state.loop.activeTask?.id).toBe(forest);
    finishLeg(other);
    expect(other.state.loop.activeTask?.id).toBe(bellhollow);
    other.cancelTask();
    other.advanceLoop(3600);
    expect(other.state.loop.currentRegionId).toBe(forest);
    expect(other.state.loop.activeTask).toBeNull();

    g.voluntaryReset();
    g.beginNextLoop();
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.regionVisitCount(witch)).toBe(3);
    expect(g.regionVisitCount(bellhollow)).toBe(3);
  });

  it("does not count an interrupted leg or start the remainder after catastrophe", () => {
    const g = fixture();
    learnBoth(g);
    const previousVisits = g.regionVisitCount(forest);
    expect(g.travelTo(bellhollow)).toBe(true);
    const clock = g.state.loop.doomClock;
    g.state.loop.inLoopClockSec = clock.elapsedSec = clock.totalDurationSec - 1;
    g.advanceLoop(5);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.currentRegionId).toBe(witch);
    expect(g.regionVisitCount(forest)).toBe(previousVisits);
  });
});

function structuredState(game: TestGame) {
  const clone = fixture();
  expect(clone.importSave(game.exportSave())).toBe(true);
  return clone.state;
}


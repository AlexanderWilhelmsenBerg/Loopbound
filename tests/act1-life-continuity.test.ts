import { describe, expect, it } from "vitest";
import { skipDialogue, veteranTestGame } from "./helpers";

const clearing = "witch_clearing";
const wood = "forest_path";
const spring = "amulet_hollow";
const observe = "act_scroll_life_observe";
const gather = "act_scroll_life_gather";
const trial = "act_scroll_life_trial";

function lifeGame() {
  const game = veteranTestGame();
  Object.assign(game.state.flags, {
    bandit_wall_cleared: true,
    trail_dressing_recipe_known: true,
    scroll_life_lead: true,
    map_known_forest_path: true,
    map_known_witch_clearing: true,
  });
  game.state.loop.worldState.path_open = true;
  game.state.loop.currentRegionId = clearing;
  return game;
}

type Game = ReturnType<typeof lifeGame>;

function settle(game: Game) {
  game.advanceLoop(game.state.loop.activeTask!.remainingLoopSec);
  skipDialogue(game);
  expect(game.state.loop.activeTask).toBeNull();
}

function go(game: Game, regionId: string) {
  expect(game.travelTo(regionId), regionId).toBe(true);
  settle(game);
  expect(game.state.loop.currentRegionId).toBe(regionId);
}

describe("Life fieldwork continuity", () => {
  it("observes at the pen, gathers a live root, and attempts the first working without resetting", () => {
    const game = lifeGame();
    const loop = game.state.loop.loopNumber;
    expect(game.performAction(observe)).toBe(true);
    settle(game);
    expect(game.state.persistent.journal.topics).toContain("topic_scroll_life_observe");
    expect(game.performAction(trial)).toBe(false);

    go(game, wood);
    go(game, spring);
    expect(game.performAction(gather)).toBe(true);
    settle(game);
    expect(game.state.loop.resources.scroll_life_supply.eq(1)).toBe(true);
    go(game, wood);
    go(game, clearing);

    expect(game.performAction(trial, "m_scroll_life_trial")).toBe(true);
    settle(game);
    expect(game.state.loop.loopNumber).toBe(loop);
    expect(game.state.loop.inLoopClockSec).toBeLessThan(3 * 3600);
    expect(game.state.loop.resources.scroll_life_supply.eq(0)).toBe(true);
    expect(game.state.persistent.journal.topics).toContain("topic_scroll_life_trial");
  });

  it("resumes an interrupted observation from remembered work", () => {
    const game = lifeGame();
    const work = game.content.actions[observe].persistentWork;
    expect(work).toBeDefined();
    const key = work!.key;
    expect(game.performAction(observe)).toBe(true);
    const duration = game.state.loop.activeTask!.remainingLoopSec;
    game.advanceLoop(duration / 2);
    const before = game.state.persistent.progress[key];
    expect(before).toBeGreaterThan(0);
    expect(before).toBeLessThan(work!.goal);
    expect(game.state.persistent.journal.topics).not.toContain("topic_scroll_life_observe");

    game.voluntaryReset();
    game.beginNextLoop();
    skipDialogue(game);
    game.state.loop.currentRegionId = clearing;
    expect(game.state.persistent.progress[key]).toBe(before);
    expect(game.performAction(observe)).toBe(true);
    expect(game.state.loop.activeTask!.remainingLoopSec).toBeLessThan(duration);
    settle(game);
    expect(game.state.persistent.journal.topics).toContain("topic_scroll_life_observe");
  });
});

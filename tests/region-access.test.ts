import { describe, expect, it } from "vitest";
import { regionUnlocked } from "../src/engine/LoopManager";
import { veteranTestGame } from "./helpers";

describe("the teachers are reachable before the fight they teach you to win", () => {
  it("opens Bellhollow from the Hollow without clearing the bandit wall", () => {
    const g = veteranTestGame();
    expect(g.state.flags.bandit_wall_cleared).toBeUndefined();
    expect(g.state.loop.worldState.path_open).not.toBe(true);
    expect(g.state.loop.currentRegionId).toBe("amulet_hollow");

    expect(regionUnlocked(g.state, g.content, "village_bellhollow")).toBe(true);
    expect(g.travelTo("village_bellhollow")).toBe(true);
    g.advanceLoop(1600);
    expect(g.state.loop.currentRegionId).toBe("village_bellhollow");
  });

  it("still gates the bandit route behind the sentry", () => {
    const g = veteranTestGame();

    for (const regionId of ["forest_path", "bandit_camp", "wizard_tower_outer"]) {
      expect(regionUnlocked(g.state, g.content, regionId), regionId).toBe(false);
    }
    expect(g.travelTo("forest_path")).toBe(false);

    // Bellhollow's own road into the woods obeys the same wall.
    g.state.loop.currentRegionId = "village_bellhollow";
    expect(g.travelTo("forest_path")).toBe(false);

    g.state.loop.worldState.path_open = true;
    expect(regionUnlocked(g.state, g.content, "forest_path")).toBe(true);
  });
});

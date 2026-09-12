import { describe, expect, it } from "vitest";
import { regionUnlocked } from "../src/engine/LoopManager";
import { newTestGame, veteranTestGame } from "./helpers";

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

  // The chase ends at the Hollow with the amulet still on the ground, and the
  // Hollow has a road to Bellhollow. Without a gate the player could break off
  // mid-kidnapping to sell herbs and take paid lessons — and that aptitude XP
  // is persistent, so the detour would carry into every later loop.
  it("keeps the village shut for the length of the prologue", () => {
    const g = newTestGame();
    g.state.loop.currentRegionId = "amulet_hollow";
    expect(g.state.flags.wore_amulet_once).toBeUndefined();

    expect(regionUnlocked(g.state, g.content, "village_bellhollow")).toBe(false);
    expect(g.travelTo("village_bellhollow")).toBe(false);
    expect(g.state.loop.currentRegionId).toBe("amulet_hollow");

    // Binding to the amulet is the only thing standing between the two states.
    g.state.flags.wore_amulet_once = true;
    expect(regionUnlocked(g.state, g.content, "village_bellhollow")).toBe(true);
    expect(regionUnlocked(g.state, g.content, "forest_path")).toBe(false);
  });
});

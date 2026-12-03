import { describe, expect, it } from "vitest";
import { locationRoutine } from "../src/ui/locationRoutine";
import { veteranTestGame } from "./helpers";

describe("ordinary local routines", () => {
  it("changes visible text with the public local day and never writes to the game", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";
    g.state.loop.inLoopClockSec = 0;
    const start = g.exportSave();
    const opening = locationRoutine(g.state);
    expect(opening).toContain("baker");
    for (let i = 0; i < 20; i++) expect(locationRoutine(g.state)).toBe(opening);
    expect(g.exportSave()).toBe(start);

    g.state.loop.inLoopClockSec = 2 * 3600;
    expect(locationRoutine(g.state)).toContain("bent hinge");
    g.state.loop.inLoopClockSec = 7 * 3600;
    expect(locationRoutine(g.state)).toContain("awning");
    g.state.loop.inLoopClockSec = 24 * 3600;
    expect(locationRoutine(g.state)).toBe(opening);

    g.state.loop.currentRegionId = "forest_path";
    expect(locationRoutine(g.state)).toContain("woodpigeon");
    expect(locationRoutine(g.state)).not.toContain("bell");
  });

  it("respects the observed raid and current access without revealing another place", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "orchard_row";
    g.state.flags.wore_amulet_once = false;
    expect(locationRoutine(g.state)).toContain("singing");
    g.state.loop.worldState.raid_happened = true;
    expect(locationRoutine(g.state)).toContain("bruising");

    g.state.loop.currentRegionId = "bandit_camp";
    g.state.flags.camp_grimoires_found = true;
    expect(locationRoutine(g.state)).toBeNull();
    g.state.loop.worldState.camp_infiltrated = true;
    expect(locationRoutine(g.state)).toContain("tin cup");
    g.state.loop.currentRegionId = "wizard_tower_inner";
    expect(locationRoutine(g.state)).toBeNull();
  });
});

import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { newTestGame, veteranTestGame } from "./helpers";
import { areaLayouts, areaScene } from "../src/ui/maps/areaState";
import { validateAreas } from "../src/ui/maps/validateAreas";
import { serializeGameState } from "../src/engine/serialize";

describe("Act I local maps", () => {
  it("covers every destination once, sharing the tower interior between its two rooms", () => {
    const g = newTestGame();
    validateAreas(areaLayouts, g.content);
    expect(() => validateAreas({}, g.content)).toThrow("Missing area map");
    const destinations = [...Object.keys(areaLayouts), "amulet_hollow", "village_bellhollow", "wizard_tower_inner"];
    expect(destinations.sort()).toEqual(Object.keys(g.content.regions).sort());
    for (const id of Object.keys(areaLayouts)) {
      g.state.loop.currentRegionId = id;
      const before = serializeGameState(g.state);
      const scene = areaScene(g.state, g.content)!;
      expect(scene.stops.length).toBeGreaterThan(0);
      expect(serializeGameState(g.state)).toEqual(before);
    }
  });

  it("loads separate terrain for every outdoor plan and keeps learned trails conditional", () => {
    const layouts = Object.values(areaLayouts);
    const files = readdirSync("src/ui/art/terrain");
    for (const layout of layouts) expect(files).toContain(layout.terrain);
    expect(new Set(layouts.map(layout => layout.terrain)).size).toBe(layouts.length);
    const broken = structuredClone(areaLayouts);
    broken.forest_path.trails[0].when = "";
    expect(() => validateAreas(broken, newTestGame().content)).toThrow(/map condition|discovery trail/);
  });

  it("keeps the relief forecast separate from actual infiltration and the tower trail", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "bandit_camp";
    const scene = () => areaScene(g.state, g.content)!;
    const stops = () => scene().stops.map(stop => stop.id);
    expect(stops()).toEqual(["entry", "pit"]);
    g.state.persistent.journal.topics.push("topic_bandit_watch_window");
    expect(stops()).toEqual(["entry", "pit", "supply"]);
    expect(scene().notes.supply).toContain("opens");
    g.state.loop.inLoopClockSec = 600;
    expect(scene().notes.supply).toContain("closes");
    g.state.loop.worldState.camp_infiltrated = true;
    expect(stops()).toContain("orders");
    expect(g.state.persistent.journal.topics).not.toContain("topic_wizard_trail");
    expect(g.content.regions.bandit_camp.travelEdges.map(edge => edge.toRegionId)).toEqual(["forest_path"]);
  });

  it("reveals the approach by survey or journal without unsealing anything", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "wizard_tower_outer";
    const scene = () => areaScene(g.state, g.content)!;
    const stops = () => scene().stops.map(stop => stop.id);
    expect(stops()).toEqual(["gate", "slope", "library"]);
    g.state.persistent.progress.explore_wizard_tower_outer = 25;
    expect(stops()).toContain("track");
    expect(stops()).not.toContain("cistern");
    g.state.persistent.progress.explore_wizard_tower_outer = 50;
    expect(stops()).toContain("cistern");
    expect(stops()).not.toContain("seam");
    g.state.persistent.journal.topics.push("poi_tower_glyph_seam");
    expect(stops()).toContain("seam");
    expect(scene().notes.gate).not.toContain("open");
    expect(g.state.loop.worldState.gate_open).not.toBe(true);
    g.state.loop.worldState.gate_open = true;
    expect(scene().notes.gate).toContain("open");
  });

  it("keeps Bess, the survey, remembered shelter and this visit independent", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "forest_path";
    const scene = () => areaScene(g.state, g.content)!;
    g.state.persistent.progress.explore_forest_path = 75;
    g.state.flags.orm_alder_shelf_known = true;
    expect(scene().actor).toBe("bess_orm");
    expect(scene().seen.has("sack")).toBe(true);
    expect(scene().stops.map(stop => stop.id)).toEqual(["bend","roots","fork","blind","sidecut","snares"]);
    g.state.loop.worldState.bram_bess_help_this_loop = true;
    expect(scene().notes.roots).toContain("Bess");
    g.state.loop.worldState.orm_sack_collected_this_loop = true;
    g.state.flags.bram_shelter_known = true;
    expect(scene().seen.has("sack")).toBe(false);
    expect(scene().seen.has("descent")).toBe(true);
    expect(scene().seen.has("prone")).toBe(false);
    g.state.loop.worldState.bram_found_this_loop = true;
    expect(scene().seen.has("prone")).toBe(true);
    g.state.loop.worldState.wounded_traveler = "on_handcart";
    expect(scene().seen.has("prone")).toBe(false);
    expect(scene().seen.has("cart")).toBe(false);
  });

  it("does not carry prologue evidence into a bound loop", () => {
    const g = newTestGame();
    g.state.loop.currentRegionId = "fallen_oak";
    const scene = () => areaScene(g.state, g.content)!;
    expect(scene().seen.has("drop")).toBe(false);
    g.state.loop.worldState.amulet_drop_seen = true;
    expect(scene().seen.has("drop")).toBe(true);
    g.state.flags.wore_amulet_once = true;
    expect(scene().seen.has("drop")).toBe(false);
  });
});

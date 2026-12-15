import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { castLayers, isCastId, options, recipes } from "../src/ui/cast";
import manifest from "../src/ui/art/player/clips.json";
import { locationRoutine, routineActor } from "../src/ui/locationRoutine";
import { veteranTestGame } from "./helpers";

describe("shared character parts", () => {
  it("fits the player idle track and resolves every look to real strip rows", () => {
    const { size, clips, cast } = manifest;
    expect(clips.idle.start).toBe(0);
    for (const [file, height] of [
      ["cast", Object.values(cast.parts).flat().length],
      ["hands", cast.skinTones.length],
    ] as const) {
      const png = readFileSync("src/ui/art/player/" + file + ".png");
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size * clips.idle.times.length, size * height]);
    }
    for (const [id, look] of Object.entries(recipes)) {
      expect(isCastId(id)).toBe(true);
      for (const slot of Object.keys(options) as (keyof typeof options)[]) {
        expect(options[slot]).toContain(look[slot]);
      }
      const layers = castLayers(look);
      expect(layers.map(layer => layer.slot)).toEqual([
        "clothes", ...(look.coat ? ["coat"] : []), "head", ...(look.hat ? ["hat"] : []),
        "sleeves", "hands", ...(look.prop ? ["prop"] : []),
      ]);
      for (const layer of layers) {
        expect(layer.width).toBeGreaterThanOrEqual(clips.idle.times.length);
        expect(layer.row).toBeGreaterThanOrEqual(0);
        expect(layer.row).toBeLessThan(layer.height);
      }
    }
    expect(isCastId("constructor")).toBe(false);
    expect(isCastId("bandit")).toBe(false);
  });

  it("changes a prop without replacing the actor, outfit or motion", () => {
    const { sentry } = recipes;
    const layers = castLayers(sentry);
    const changed = castLayers({ ...sentry, prop: "lantern" });
    expect(changed.slice(0, -1)).toEqual(layers.slice(0, -1));
    expect(changed[changed.length - 1].row).not.toBe(layers[layers.length - 1].row);
    expect(() => castLayers({ ...sentry, hat: "nonexistent" })).toThrow("Unknown cast part");
  });
});

describe("people outside the village", () => {
  it("doesn't reveal Bess until the shelf is known and doesn't leave her there after departure", () => {
    const { state } = veteranTestGame();
    state.loop.currentRegionId = "forest_path";
    state.flags.orm_alder_shelf_known = false;
    expect(routineActor(state)).toBeUndefined();
    state.flags.orm_alder_shelf_known = true;
    expect(routineActor(state)).toBe("bess_orm");
    expect(locationRoutine(state)).toContain("Bess");
    for (const flag of ["orm_shelf_closed_this_loop", "orm_sack_collected_this_loop"]) {
      state.loop.worldState[flag] = true;
      expect(routineActor(state)).toBeUndefined();
      expect(locationRoutine(state)).not.toContain("Bess");
      state.loop.worldState[flag] = false;
    }
    state.loop.worldState.wounded_traveler = "on_handcart";
    expect(routineActor(state)).toBeUndefined();
  });

  it("shows the ferryman and watchkeeper only during their authored visits", () => {
    const { state } = veteranTestGame();
    const at = (hour: number) => {
      state.loop.inLoopClockSec = hour * 3600;
      return routineActor(state);
    };
    state.loop.currentRegionId = "ridge_beacon";
    expect([at(2), at(3), at(6)]).toEqual(["watchkeeper", undefined, "watchkeeper"]);
    state.loop.currentRegionId = "bell_relay";
    expect([at(6), at(7), at(10)]).toEqual([undefined, "ferryman", undefined]);
  });
});

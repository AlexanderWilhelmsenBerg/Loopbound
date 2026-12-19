import { describe, expect, it } from "vitest";
import { directionFromKeys, knownHollowPaths, stepInHollow, type WalkDirection } from "../src/ui/maps/hollowMovement";

describe("Hollow overworld movement", () => {
  it.each<[string[], WalkDirection]>([
    [["KeyW"], "north"], [["KeyW", "KeyD"], "northeast"], [["KeyD"], "east"],
    [["KeyS", "KeyD"], "southeast"], [["KeyS"], "south"], [["KeyS", "KeyA"], "southwest"],
    [["KeyA"], "west"], [["KeyW", "KeyA"], "northwest"],
  ])("keeps the same travel speed in %j", (keys, facing) => {
    const start = { x: 559, y: 477 };
    expect(directionFromKeys(new Set(keys))).toBe(facing);
    const finish = stepInHollow(start, facing, 11, knownHollowPaths(new Set()));
    expect(Math.hypot(finish.x - start.x, finish.y - start.y)).toBeCloseTo(11);
  });

  it("cancels opposite keys and keeps the remaining axis", () => {
    expect(directionFromKeys(new Set(["KeyW", "ArrowDown"]))).toBeUndefined();
    expect(directionFromKeys(new Set(["KeyW", "ArrowDown", "ArrowRight"]))).toBe("east");
  });

  it("keeps the western path closed until it is discovered and stays inside the map afterward", () => {
    function walkWest(topics: string[]) {
      const paths = knownHollowPaths(new Set(topics));
      let position = { x: 345, y: 394 };
      for (let i = 0; i < 60; i++) position = stepInHollow(position, "west", 5, paths);
      return position;
    }
    expect(walkWest([]).x).toBeGreaterThan(310);
    const known = walkWest(["poi_hollow_west_watch"]);
    expect(known.x).toBeLessThan(110);
    expect(known.x).toBeGreaterThan(80);
  });
});

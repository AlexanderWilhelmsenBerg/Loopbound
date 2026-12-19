import { describe, expect, it } from "vitest";
import { places, type Place } from "../src/jrpg/content";
import {
  approach,
  begin,
  cost,
  inspect,
  LIMIT,
  nearby,
  readSave,
  rewind,
  tracking,
  turn,
  walk,
  type Journey,
} from "../src/jrpg/game";
import { directions, distance, fromKeys, route, walkable } from "../src/jrpg/movement";

function reach(s: Journey, id: Place) {
  const target = places[id];
  expect(s.zone).toBe(target.zone);
  const path = route(s.zone, s.position, target);
  expect(path.length).toBeGreaterThan(0);
  for (const p of path) {
    for (let n = 0; n < 4 && distance(s.position, p) > 0.1; n++) s = walk(s, p, 8);
    expect(distance(s.position, p)).toBeLessThan(0.1);
  }
  expect(nearby(s)).toBe(id);
  return s;
}
function visit(s: Journey, id: Place) {
  return inspect(reach(s, id)).state;
}
function watch() {
  return visit(visit(begin("Wren"), "camp"), "west");
}
function ruins() {
  return visit(visit(visit(begin("Kestrel"), "spring"), "camp"), "vines");
}

describe("The Hollow standalone chapter", () => {
  it("reads eight directions, normalizes diagonals and does not charge blocked steps", () => {
    const s = begin("Wren");
    for (const facing of directions) {
      expect(distance(walk(s, facing, 6).position, s.position)).toBeCloseTo(6);
    }
    expect(fromKeys(new Set(["KeyW", "ArrowLeft"]))).toBe("northwest");
    expect(fromKeys(new Set(["ArrowRight", "KeyA"]))).toBeUndefined();
    expect(walkable("watch", { x: 780, y: 500 })).toBe(false);
    const wall: Journey = { ...s, position: { x: 17, y: 505 } };
    expect(walk(wall, "west", 8).elapsed).toBe(0);
  });
  it("keeps the west trail and the hidden clearing closed until their own discoveries", () => {
    const start = begin("Wren");
    expect(visit(start, "west").zone).toBe("hollow");
    expect(visit(start, "vines").zone).toBe("hollow");
    const water = visit(start, "spring");
    expect(tracking(water)).toBe(1);
    expect(inspect(water)).toMatchObject({ state: water });
    expect(inspect(water).scene).toBeUndefined();
    expect(visit(water, "vines").zone).toBe("hollow");
    const bag = visit(start, "camp");
    expect(tracking(inspect(bag).state)).toBe(1);
    expect(visit(bag, "vines").zone).toBe("hollow");
    expect(ruins().zone).toBe("ruins");
  });
  it("allows a round trip to every exit and keeps the roads playable on the next loop", () => {
    const current = visit(visit(ruins(), "altar"), "chest");
    const back = visit(current, "south");
    const bridge = visit(visit(back, "west"), "bridge");
    const home = visit(bridge, "east");
    expect(visit(home, "oak").zone).toBe("hollow");
    expect(inspect(bridge).reward).toBeUndefined();
    expect(current.bracer).toBe(true);
    const next = rewind(home);
    expect(next).toMatchObject({ loop: 2, hp: 6, water: 0, bracer: false, elapsed: 0, memory: home.memory });
    expect(visit(next, "vines").zone).toBe("ruins");
    expect(cost(next, "spring")).toBe(2);
  });
  it("requires the sentry and the right knowledge, then permits the quiet approach", () => {
    const fresh = watch();
    expect(approach(fresh, "fight").state).toBe(fresh);
    const guard = reach(fresh, "sentry");
    expect(approach(guard, "sneak").state).toBe(guard);
    expect(approach(guard, "evocation").state).toBe(guard);
    const trained = visit(guard, "bridge");
    expect(approach(reach(trained, "sentry"), "sneak").state.ending).toBe("sneak");
  });
  it("makes the flame reachable in time including an optional chest detour", () => {
    const temple = visit(visit(ruins(), "chest"), "altar");
    expect(inspect(temple).reward).toBeUndefined();
    const s = reach(visit(visit(temple, "south"), "west"), "sentry");
    const out = approach(s, "evocation");
    expect(out.state.ending).toBe("evocation");
    expect(out.state.elapsed).toBeLessThan(LIMIT);
    expect(readSave(JSON.stringify(out.state))).toEqual(out.state);
  });
  it("persists a fight mid-turn and rewards guarding instead of attacking blindly", () => {
    let s = approach(reach(watch(), "sentry"), "fight").state;
    expect(walk(s, "south", 5)).toBe(s);
    expect(turn(s, "drink").state).toBe(s);
    s = turn(s, "strike").state;
    expect(readSave(JSON.stringify(s))).toEqual(s);
    expect(turn(s, "strike").state.ending).toBe("lost");
    s = turn(turn(turn(s, "guard").state, "strike").state, "guard").state;
    expect(s).toMatchObject({ ending: "fight", hp: 2 });
  });
  it("keeps dusk fixed, resets per-loop supplies, and rejects unrelated or unreachable saves", () => {
    const s = visit(begin("Wren"), "spring");
    const late = walk({ ...s, elapsed: LIMIT - 0.001 }, "west", 4);
    expect(late.ending).toBe("dusk");
    expect(rewind(late).memory.print).toBe(true);
    expect(readSave(null)).toBeNull();
    expect(readSave("{")).toBeNull();
    expect(readSave('{"meta":{},"loop":{}}')).toBeNull();
    expect(readSave(JSON.stringify({ ...s, zone: "ruins", position: { x: 774, y: 255 } }))).toBeNull();
    expect(readSave(JSON.stringify({ ...s, position: { x: 0, y: 0 } }))).toBeNull();
  });
});

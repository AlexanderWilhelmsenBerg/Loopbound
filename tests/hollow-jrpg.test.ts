import { describe, expect, it } from "vitest";
import { drawMap } from "../src/jrpg/maps/draw";
import { CURRENT, FALL, HEIGHT, LEAVES, POOL, WIDTH } from "../src/jrpg/scenery";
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
import { entries, sections } from "../src/jrpg/journalEntries";
import { canCross, directions, distance, fromKeys, route, walkable } from "../src/jrpg/movement";

function reach(s: Journey, id: Place) {
  const target = places[id];
  expect(s.zone).toBe(target.zone);
  const path = route(s.zone, s.position, target);
  expect(path.length).toBeGreaterThan(0);
  for (const p of path) {
    const steps = Math.ceil(distance(s.position, p) / 8);
    for (let n = 0; n < steps && distance(s.position, p) > 0.1; n++) s = walk(s, p, 8);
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
  it("keeps feet on the ground at the camp ledge, river, watch and courtyard", () => {
    const rock = { x: 929, y: 772 };
    for (const [x, y] of [
      [929, 772],
      [939, 750],
      [606, 808],
      [779, 665],
      [872, 665],
      [914, 659],
      [752, 408],
      [1380, 397],
    ]) {
      expect(walkable("hollow", { x, y })).toBe(false);
    }
    for (const [x, y] of [
      [232, 231],
      [529, 575],
      [780, 608],
      [420, 510],
    ])
      expect(walkable("watch", { x, y })).toBe(false);
    for (const [x, y] of [
      [513, 570],
      [1050, 560],
      [1370, 458],
      [774, 216],
    ])
      expect(walkable("ruins", { x, y })).toBe(false);
    let s = { ...begin("Kestrel"), position: { x: 929, y: 712 } };
    expect(walkable("hollow", s.position)).toBe(true);
    for (let i = 0; i < 18; i++) s = walk(s, "south", 8);
    expect(s.position.y).toBeLessThan(744);
    expect(walk(s, rock, 9).position).toEqual(s.position);
    const lower = { x: 934, y: 815 };
    const start = { x: 929, y: 712 };
    expect(canCross("hollow", start, lower)).toBe(false);
    const path = route("hollow", start, lower);
    expect(path.length).toBeGreaterThan(1);
    for (let i = 0; i < path.length; i++)
      expect(canCross("hollow", path[i - 1] ?? start, path[i])).toBe(true);
    expect(distance(path[path.length - 1], lower)).toBeLessThan(10);
  });
  it("starts tap routes even when the nearest grid square is across a corner", () => {
    for (const p of [
      { x: 1361, y: 397 },
      { x: 1335, y: 409 },
    ]) {
      const path = route("watch", p, places.bridge);
      expect(path.length).toBeGreaterThan(0);
      expect(canCross("watch", p, path[0])).toBe(true);
    }
    for (const p of [
      { x: 745, y: 889 },
      { x: 753, y: 901 },
    ])
      expect(route("ruins", p, places.altar).length).toBeGreaterThan(0);
  });
  it("rescues old saves on a rock and reconstructs notes without inventing loops", () => {
    const prior = {
      ...visit(begin("Kestrel"), "camp"),
      loop: 4,
      journal: undefined,
      position: { x: 929, y: 772 },
    };
    const repaired = readSave(JSON.stringify(prior))!;
    expect(repaired).toMatchObject({
      hero: "Kestrel",
      memory: prior.memory,
      loop: 4,
      elapsed: prior.elapsed,
      journal: { seen: { camp: 0 }, history: [] },
    });
    expect(walkable("hollow", repaired.position)).toBe(true);
    expect(distance(prior.position, repaired.position)).toBeLessThan(55);
    expect(entries(repaired, "Notes")[0].text).toContain("Wren");
    expect(
      readSave(
        JSON.stringify({
          ...repaired,
          journal: {
            seen: { oak: 9 },
            history: [null, {}, { loop: 1, minutes: 1, zone: "bad", ending: "lost" }],
          },
        }),
      )?.journal,
    ).toEqual(repaired.journal);
    const oldBattle = approach(reach(watch(), "sentry"), "fight").state;
    const loaded = readSave(
      JSON.stringify({ ...oldBattle, position: { x: 316, y: 242 }, journal: undefined }),
    )!;
    expect(nearby(loaded)).toBe("sentry");
    expect(loaded.battle).toEqual(oldBattle.battle);
  });
  it("records only discovered characters and clues, and keeps a bounded loop history", () => {
    const start = begin("Wren");
    const pages = sections.flatMap((tab) => entries(start, tab));
    expect(JSON.stringify(pages)).not.toMatch(/sentry|Lost Court|Evocation|thorn wall|Sneak past/i);
    const blocked = visit(start, "vines");
    expect(JSON.stringify(entries(blocked, "Notes"))).not.toContain("clearing");
    const learned = visit(visit(visit(start, "oak"), "camp"), "spring");
    const next = rewind(learned);
    expect(entries(next, "Notes")).toEqual(entries(learned, "Notes"));
    expect(entries(next, "Loops")[0].text).toContain("Water 0 / 2");
    expect(entries(next, "Loops")[1].title).toContain("Rewound");
    const guard = visit(visit(visit(next, "west"), "bridge"), "sentry");
    expect(entries(guard, "People").map((e) => e.title)).toContain("West sentry");
    const won = approach(guard, "sneak").state;
    let replay = rewind(won);
    expect(entries(replay, "Skills").map((e) => e.title)).toContain("Sneak past");
    expect(entries(replay, "Loops")[1].title).toContain("Slipped past");
    for (let i = 0; i < 15; i++) replay = rewind(replay);
    expect(replay.journal.history).toHaveLength(12);
    expect(readSave(JSON.stringify(replay))).toEqual(replay);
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

describe("Code-drawn exploration fields", () => {
  for (const zone of ["hollow", "watch", "ruins"] as const) {
    it(`${zone} keeps the trail dry and assigns motion to the visible objects`, () => {
      const { material, color } = drawMap(zone);
      expect(color.length).toBe(WIDTH * HEIGHT);
      expect(color.includes(0)).toBe(false);
      expect(material.includes(LEAVES)).toBe(true);
      expect(material.includes(FALL)).toBe(true);
      for (let i = 0; i < material.length; i++) {
        if (material[i] < POOL) continue;
        const point = { x: i % WIDTH, y: Math.floor(i / WIDTH) };
        if (walkable(zone, point)) throw new Error(`Water on walkable ${zone} at ${point.x}, ${point.y}`);
      }
      const at = (x: number, y: number) => material[y * WIDTH + x];
      if (zone === "hollow") {
        expect(at(1275, 278)).toBe(0);
        expect(at(1300, 346)).toBe(POOL);
        expect(at(1400, 228)).toBe(FALL);
        expect(at(916, 654)).toBe(0);
        expect(at(929, 773)).toBe(0);
      } else if (zone === "watch") {
        expect(at(755, 460)).toBe(CURRENT);
        expect(at(775, 580)).toBe(0);
        expect(at(459, 579)).toBe(0);
      } else {
        expect(at(1245, 385)).toBe(FALL);
        expect(at(1367, 454)).toBe(0);
        expect(at(767, 565)).toBe(0);
      }
    }, 20000);
  }
});

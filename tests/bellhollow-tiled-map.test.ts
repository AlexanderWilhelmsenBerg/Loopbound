import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { formatWorldTime } from "../src/engine/worldTime";
import { mapLighting } from "../src/ui/maps/MapLighting";
import { readTiledMap } from "../src/ui/maps/tiledMap";
import source from "../src/ui/maps/bellhollow.tmj?raw";

const hour = 3600;
const art = import.meta.glob<string>("../src/ui/art/{bellhollow*,village/*}.png", {
  eager: true, query: "?url", import: "default",
});
const assets = Object.fromEntries(Object.entries(art).map(([path, url]) => [path.replace("../src/ui/", "../"), url]));

describe("Bellhollow's Tiled map", () => {
  it("connects the authored points and art gates to real engine content", () => {
    const content = loadContent();
    const map = readTiledMap(source, assets);
    expect([map.width, map.height]).toEqual([1152, 768]);
    expect(map.hero).toMatchObject({ x: 536, y: 685 });
    const milestones = content.regions[map.region].exploration?.milestones ?? [];
    const gatedStops = map.stops.filter((stop) => stop.poi);
    expect(gatedStops).toHaveLength(2);
    for (const stop of map.stops) {
      if (stop.poi) expect(milestones.some((place) => place.id === stop.poi)).toBe(true);
      for (const id of stop.actions ?? []) expect(content.actions[id], id).toBeDefined();
    }
    expect(map.layers.flatMap((layer) => layer.images.map((image) => image.poi).filter(Boolean)))
      .toEqual(gatedStops.map((stop) => stop.poi));
  });

  it("lets Bellhollow paint a modular village atlas on its own tile layer", () => {
    const json = JSON.parse(source);
    const palette = json.tilesets.find((tile: { name: string }) => tile.name === "Loopbound Modular Village");
    const data = new Array(json.width * json.height).fill(0);
    data[json.width + 1] = palette.firstgid + 54;
    data[json.width + 2] = palette.firstgid + 55;
    json.layers.push({
      name: "village-scene-test", type: "tilelayer", width: json.width, height: json.height, data,
      properties: [{ name: "atlas", value: palette.name }],
    });
    const map = readTiledMap(JSON.stringify(json), assets);
    expect(map.layers.find((layer) => layer.name === "village-scene-test")?.images)
      .toMatchObject([{ x: 32, y: 32, width: 64, crop: { x: 0, y: 192 } }]);
  });

  it("applies edited tiles, points, and landmark positions without changing discovery IDs", () => {
    const json = JSON.parse(source);
    const paths = json.layers.find((layer: { name: string }) => layer.name === "paths");
    paths.data[0] = 0;
    const points = json.layers.find((layer: { name: string }) => layer.name === "points-of-interest");
    points.objects.find((object: { name: string }) => object.name === "Bell Loft").x += 32;
    const landmarks = json.layers.find((layer: { name: string }) => layer.name === "landmarks");
    landmarks.objects.find((object: { name: string }) => object.name === "Bell Loft").x += 32;
    const original = readTiledMap(source, assets);
    const changed = readTiledMap(JSON.stringify(json), assets);
    expect(changed.layers.find((layer) => layer.name === "paths")?.images[0])
      .toMatchObject({ x: 32, width: 1120, crop: { x: 32, y: 0 } });
    expect(changed.stops.find(({ id }) => id === "bellLoft")).toMatchObject({ x: 568, poi: "poi_bellhollow_bell_loft" });
    const bell = (map: typeof original) => map.layers.find(({ name }) => name === "landmarks")?.images[1];
    expect(bell(changed)?.x).toBe((bell(original)?.x ?? 0) + 32);
    expect(bell(changed)?.poi).toBe("poi_bellhollow_bell_loft");
  });
});

describe("world time and map light", () => {
  it("starts at noon and shares civil time across loops and profiles", () => {
    expect(formatWorldTime(0)).toBe("Day 1 · 12:00");
    expect(formatWorldTime(5 * hour)).toBe("Day 1 · 17:00");
    expect(formatWorldTime(12 * hour - 1)).toBe("Day 1 · 23:59");
    expect(formatWorldTime(12 * hour)).toBe("Day 2 · 00:00");
    expect(formatWorldTime(36 * hour)).toBe("Day 3 · 00:00");
    expect(formatWorldTime(120 * hour)).toBe("Day 6 · 12:00");
    expect(mapLighting(0).phase).toBe("Day");
    expect(mapLighting(7 * hour)).toMatchObject({ phase: "Dusk", night: 0.5 });
    expect(mapLighting(12 * hour).phase).toBe("Night");
    expect(mapLighting(18 * hour)).toMatchObject({ phase: "Dawn", night: 0.5 });
    expect(mapLighting(24 * hour).phase).toBe("Day");
  });
});

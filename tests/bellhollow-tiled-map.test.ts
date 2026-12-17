import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { formatWorldTime } from "../src/engine/worldTime";
import { alignBellhollowPainting } from "../src/ui/maps/bellhollowPainting";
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
    expect(gatedStops.map(stop => stop.poi)).toEqual(milestones.slice(0, 3).map(place => place.id));
    for (const stop of map.stops) {
      if (stop.poi) expect(milestones.some((place) => place.id === stop.poi)).toBe(true);
      for (const id of stop.actions ?? []) expect(content.actions[id], id).toBeDefined();
    }
    expect(map.layers.flatMap((layer) => layer.images.map((image) => image.poi).filter(Boolean)))
      .toEqual(gatedStops.map((stop) => stop.poi));
  });

  it("keeps the authored triggers and action links over the production painting", () => {
    const tiled = readTiledMap(source, assets);
    const painted = alignBellhollowPainting(tiled);

    expect([painted.width, painted.height, painted.region]).toEqual([tiled.width, tiled.height, tiled.region]);
    expect(painted.hero).not.toMatchObject({ x: tiled.hero.x, y: tiled.hero.y });
    expect(painted.stops.map(({ id, name, poi, actions }) => ({ id, name, poi, actions })))
      .toEqual(tiled.stops.map(({ id, name, poi, actions }) => ({ id, name, poi, actions })));
    expect(painted.residents.map(({ name, actor, poi, shift, left }) => ({ name, actor, poi, shift, left })))
      .toEqual(tiled.residents.map(({ name, actor, poi, shift, left }) => ({ name, actor, poi, shift, left })));
    expect(painted.stops.every(({ x, y }) => x > 0 && x < painted.width && y > 0 && y < painted.height)).toBe(true);
    expect(painted.layers.flatMap((layer) => layer.images.map(({ landmark }) => landmark)))
      .toEqual(["mill-cart-broken", "barn-cart-mended", "carters-yard", "maren-bed"]);
  });

  it("leaves the four roads open and anchors Poll’s actions at the forge", () => {
    const json = JSON.parse(source);
    const wall = json.layers.find((item: { name: string }) => item.name === "palisade");
    const at = (x: number, y: number) => wall.data[x + json.width * y];
    expect([at(18, 2), at(22, 2), at(15, 23), at(19, 23),
      at(0, 9), at(0, 12), at(34, 10), at(34, 13)]).not.toContain(0);
    expect([at(19, 2), at(20, 2), at(21, 2), at(16, 23), at(17, 23), at(18, 23),
      at(0, 10), at(0, 11), at(34, 11), at(34, 12)]).toEqual(Array(10).fill(0));

    const map = readTiledMap(source, assets);
    const forge = map.stops.find(({ id }) => id === "forge");
    expect(forge?.actions).toEqual(["act_ask_poll_about_charcoal", "act_deliver_orm_charcoal"]);
    expect(forge?.poi).toBeUndefined();
    expect(map.stops.find(({ id }) => id === "mill")?.actions).toEqual(["act_read_poll_mill_slate"]);
    expect(map.stops.find(({ id }) => id === "market")?.actions).not.toContain("act_ask_poll_about_charcoal");
    expect(map.residents.filter(person => person.actor === "poll").map(person => person.name))
      .toEqual(["poll-at-forge", "poll-at-mill"]);
    const landmarks = map.layers.flatMap((item) => item.images.map((image) => image.landmark));
    expect(landmarks).not.toContain("poll-at-forge");
    expect(landmarks).not.toContain("poll-at-mill");
    expect(landmarks).toEqual(expect.arrayContaining(
      ["poll-smithy", "grain-barn", "cooperage", "market-well", "produce-handcart", "grocers-stall",
        "mill-cart-broken", "barn-cart-mended"],
    ));
  });

  it("places the new buildings, both wheat stages, and the harvest props", () => {
    const json = JSON.parse(source);
    const houses = json.tilesets.find((item: { name: string }) => item.name === "Bellhollow house and harvest sprites");
    const buildingObjects = json.layers.find((item: { name: string }) => item.name === "buildings").objects;
    const smithy = buildingObjects.find((item: { name: string }) => item.name === "Poll’s smithy");
    const houseGids = buildingObjects.filter((item: { gid: number }) => item !== smithy)
      .map((item: { gid: number }) => item.gid);
    expect(houseGids.every((gid: number) => gid >= houses.firstgid && gid < houses.firstgid + houses.tilecount)).toBe(true);

    const crops = json.layers.find((item: { name: string }) => item.name === "cropland").data;
    const palette = json.tilesets.find((item: { name: string }) => item.name === "Bellhollow palisade and field");
    expect(crops).toContain(palette.firstgid + 8);
    expect(crops).toContain(palette.firstgid + 10);

    const fence = json.layers.find((item: { name: string }) => item.name === "field-fences").data;
    const gateRow = 15 * json.width;
    expect(fence.slice(gateRow + 6, gateRow + 8)).toEqual([0, 0]);
    expect(fence[gateRow + 5]).not.toBe(0);
    expect(fence[gateRow + 8]).not.toBe(0);
    const yardRow = 18 * json.width;
    expect(crops.slice(yardRow + 6, yardRow + 8)).toEqual([0, 0]);
    expect(crops.slice(yardRow + 12, yardRow + 14)).toEqual([0, 0]);

    const map = readTiledMap(source, assets);
    const layers = map.layers.map(({ name }) => name);
    expect(layers.slice(0, 2)).toEqual(["painted-terrain", "forest"]);
    expect(map.layers[0].images[0]).toMatchObject({ width: 1152, height: 768 });
    expect(map.layers[0].images[0].url).toContain("bellhollow-terrain");
    expect(layers).not.toContain("paths");
    const millArt = map.layers.find((layer) => layer.name === "buildings")?.images
      .filter(({ key }) => key === 11 || key === 76);
    expect(millArt?.map(({ key }) => key)).toEqual([11, 76]);
    const furnishings = map.layers.find((item) => item.name === "furnishings")?.images.map((item) => item.landmark);
    expect(furnishings).toEqual(expect.arrayContaining(["loose-hay-pile", "round-hay-bale", "field-scarecrow"]));
    const bellLoft = map.layers.find((item) => item.name === "landmarks")?.images
      .find((item) => item.landmark === "bell-loft");
    expect(bellLoft).toMatchObject({ poi: "poi_bellhollow_bell_loft" });
    expect(bellLoft?.url).toContain("new-bell-loft");
  });

  it("anchors residents at editable points and rejects unknown cast recipes", () => {
    const json = JSON.parse(source);
    const layer = json.layers.find((item: { name: string }) => item.name === "residents");
    const original = readTiledMap(source, assets);
    const limited = original.residents.filter(person => person.poi);
    expect(limited.map(person => person.actor).sort()).toEqual(["brandon", "orren_pike"]);
    for (const { poi } of limited) expect(original.stops.some(stop => stop.poi === poi)).toBe(true);
    layer.offsetx = 17;
    layer.objects[1].visible = false;
    const moved = readTiledMap(JSON.stringify(json), assets).residents;
    expect(moved[0].x).toBe(original.residents[0].x + 17);
    expect(moved).toHaveLength(original.residents.length - 1);
    layer.objects[0].properties.find((prop: { name: string }) => prop.name === "actor").value = "missing";
    expect(() => readTiledMap(JSON.stringify(json), assets)).toThrow("Invalid or duplicate Tiled resident");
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
    for (const layer of json.layers.slice(0, 4)) layer.visible = true;
    json.layers.find((layer: { name: string }) => layer.name === "painted-terrain").visible = false;
    paths.data[0] = 0;
    const points = json.layers.find((layer: { name: string }) => layer.name === "points-of-interest");
    points.objects.find((object: { name: string }) => object.name === "Bell Loft").x += 32;
    const landmarks = json.layers.find((layer: { name: string }) => layer.name === "landmarks");
    landmarks.objects.find((object: { name: string }) => object.name === "Bell Loft").x += 32;
    const original = readTiledMap(source, assets);
    const changed = readTiledMap(JSON.stringify(json), assets);
    expect(changed.layers.slice(0, 4).map(layer => layer.name)).toEqual(["ground", "farm-track", "paths", "yard-paths"]);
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

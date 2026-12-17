import { isCastId } from "../cast";
import type { MapStop } from "./LocationMap";

interface TiledProperty {
  name: string;
  value: string | number | boolean;
}

interface TiledImage {
  image: string;
  imagewidth: number;
  imageheight: number;
}

interface TiledTileset extends Partial<TiledImage> {
  firstgid: number;
  name: string;
  columns: number;
  tilecount: number;
  tiles?: (TiledImage & { id: number })[];
}

interface TiledObject {
  id: number;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  gid?: number;
  point?: boolean;
  visible?: boolean;
  rotation?: number;
  properties?: TiledProperty[];
}

interface TiledLayer {
  name: string;
  type: "tilelayer" | "objectgroup" | "imagelayer";
  opacity?: number;
  visible?: boolean;
  offsetx?: number;
  offsety?: number;
  data?: number[];
  width?: number;
  height?: number;
  objects?: TiledObject[];
  image?: string;
  properties?: TiledProperty[];
}

interface TiledSource {
  orientation: string;
  infinite: boolean;
  height: number;
  width: number;
  tilewidth: number;
  tileheight: number;
  layers: TiledLayer[];
  tilesets: TiledTileset[];
  properties: TiledProperty[];
}

export interface MapImage {
  x: number;
  y: number;
  width: number;
  height: number;
  url: string;
  key: string | number;
  crop?: { x: number; y: number; width: number; height: number };
  rotation?: number;
  poi?: string;
  landmark?: string;
}

interface MapLight {
  x: number;
  y: number;
  radius: number;
  poi?: string;
}

function property(element: { properties?: TiledProperty[] }, name: string): string | undefined {
  const value = element.properties?.find((entry) => entry.name === name)?.value;
  return typeof value === "string" ? value : undefined;
}

function objectImages(
  layer: TiledLayer,
  sprites: Map<number, TiledImage>,
  asset: (path: string) => string,
): MapImage[] {
  return (layer.objects ?? []).flatMap((object) => {
    if (object.visible === false || object.gid === undefined) return [];
    const sprite = sprites.get(object.gid);
    if (!sprite) throw new Error("Unknown Tiled sprite GID " + object.gid + " in " + layer.name);
    return [{
      x: object.x, y: object.y, width: object.width, height: object.height,
      url: asset(sprite.image), key: object.id, rotation: object.rotation,
      poi: property(object, "poi"), landmark: property(object, "landmark"),
    }];
  });
}

function tileImages(map: TiledSource, layer: TiledLayer, asset: (path: string) => string): MapImage[] {
  const data = layer.data;
  const setName = property(layer, "atlas");
  const set = map.tilesets.find((tileset) => tileset.name === setName && tileset.image);
  const cols = layer.width;
  if (!set?.image || !set.imagewidth || !set.imageheight || !data || !cols ||
      data.length !== cols * (layer.height ?? 0) || !set.columns) {
    throw new Error("Invalid Tiled tile layer " + layer.name + ". Use its named atlas and a CSV tile array.");
  }

  const url = asset(set.image);
  const { tilewidth: w, tileheight: h } = map;
  if (layer.width === set.columns && data.length === set.tilecount &&
      data.every((gid, index) => gid === set.firstgid + index)) {
    return [{ x: 0, y: 0, width: cols * w, height: data.length / cols * h, key: layer.name, url }];
  }

  const images: MapImage[] = [];
  // Merge consecutive cells from the same atlas row into one cropped image.
  for (let i = 0; i < data.length;) {
    const gid = data[i];
    if (!gid) {
      i++;
      continue;
    }
    const tile = gid - set.firstgid;
    if (tile < 0 || tile >= set.tilecount) {
      throw new Error("Unsupported Tiled tile GID " + gid + " in " + layer.name);
    }
    const col = tile % set.columns;
    const x = i % cols;
    const max = Math.min(cols - x, set.columns - col, set.tilecount - tile);
    let length = 1;
    while (length < max && data[i + length] === gid + length) length++;
    images.push({
      x: x * w, y: Math.floor(i / cols) * h, width: length * w, height: h, key: i, url,
      crop: { x: col * w, y: Math.floor(tile / set.columns) * h, width: set.imagewidth, height: set.imageheight },
    });
    i += length;
  }
  return images;
}

export function readTiledMap(json: string, assets: Record<string, string>) {
  const map = JSON.parse(json) as TiledSource;
  if (map.orientation !== "orthogonal" || map.infinite || map.tilewidth !== 32 || map.tileheight !== 32 ||
      !Number.isInteger(map.width) || !Number.isInteger(map.height) || map.width <= 0 || map.height <= 0) {
    throw new Error("Loopbound maps use a finite orthogonal 32-pixel grid.");
  }
  const asset = (path: string) => {
    const url = assets[path];
    if (!url) throw new Error("Missing Tiled atlas or sprite " + path);
    return url;
  };
  const sprites = new Map<number, TiledImage>();
  for (const set of map.tilesets) {
    for (const tile of set.tiles ?? []) sprites.set(set.firstgid + tile.id, tile);
  }

  const points = (name: string) => {
    const layer = map.layers.find((item) => item.name === name && item.type === "objectgroup" && item.visible !== false);
    return (layer?.objects ?? []).filter((object) => object.point && object.visible !== false).map((object) => ({
      ...object, x: object.x + (layer?.offsetx ?? 0), y: object.y + (layer?.offsety ?? 0),
    }));
  };
  const region = property(map, "region");
  const [hero, ...otherSpawns] = points("player");
  if (!region || !hero || otherSpawns.length) throw new Error("A Tiled map needs a region and one player point.");
  const stopIds = new Set<string>();
  const stops: MapStop[] = points("points-of-interest").map((object) => {
    const id = property(object, "stopId");
    if (!id || !object.name || stopIds.has(id)) throw new Error("Invalid or duplicate Tiled stop " + object.name);
    stopIds.add(id);
    return {
      id, name: object.name, x: object.x, y: object.y, poi: property(object, "poi"),
      actions: property(object, "actions")?.split(",").map((action) => action.trim()).filter(Boolean),
    };
  });
  const residentNames = new Set<string>();
  const residents = points("residents").map((object) => {
    const actor = property(object, "actor");
    const facing = property(object, "facing") ?? "right";
    const shift = property(object, "shift") ?? "always";
    if (!actor || !isCastId(actor) || !object.name || residentNames.has(object.name) ||
        !["left", "right"].includes(facing) || !["day", "evening", "always"].includes(shift)) {
      throw new Error("Invalid or duplicate Tiled resident " + object.name);
    }
    residentNames.add(object.name);
    return {
      name: object.name, actor, x: object.x, y: object.y, left: facing === "left", shift, poi: property(object, "poi"),
    };
  });
  const lights: MapLight[] = points("lights").map((object) => {
    const radius = object.properties?.find((entry) => entry.name === "radius")?.value;
    if (typeof radius !== "number" || !Number.isFinite(radius) || radius <= 0) {
      throw new Error("A Tiled light needs a positive radius " + object.name);
    }
    return { x: object.x, y: object.y, radius, poi: property(object, "poi") };
  });

  const effects = points("effects").map((object) => {
    const effect = property(object, "effect");
    if (effect !== "smoke" && effect !== "glint") throw new Error("Unknown Tiled scenery effect " + object.name);
    return { id: object.id, x: object.x, y: object.y, effect, poi: property(object, "poi") };
  });

  const width = map.width * map.tilewidth;
  const height = map.height * map.tileheight;
  const layers = map.layers.flatMap((layer) => {
    if (["player", "points-of-interest", "lights", "effects", "residents"].includes(layer.name)) return [];
    let images: MapImage[];
    switch (layer.type) {
      case "tilelayer":
        images = tileImages(map, layer, asset);
        break;
      case "objectgroup":
        images = objectImages(layer, sprites, asset);
        break;
      case "imagelayer":
        if (!layer.image) throw new Error("Missing image for Tiled layer " + layer.name);
        images = [{ x: 0, y: 0, width, height, key: layer.name, url: asset(layer.image) }];
        break;
      default:
        throw new Error("Unsupported Tiled layer " + layer.name);
    }
    // Hidden terrain guides are still editable and must pass the same checks.
    if (layer.visible === false) return [];
    return [{
      name: layer.name, images, poi: property(layer, "poi"), opacity: layer.opacity ?? 1,
      x: layer.offsetx ?? 0, y: layer.offsety ?? 0,
    }];
  });

  return { region, width, height, hero, stops, lights, layers, effects, residents };
}

export type TiledMap = ReturnType<typeof readTiledMap>;

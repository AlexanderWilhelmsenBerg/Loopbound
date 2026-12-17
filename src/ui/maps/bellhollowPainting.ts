import type { MapImage, TiledMap } from "./tiledMap";

interface Point {
  x: number;
  y: number;
}

// Coordinates are in the unchanged 1152 × 768 map space, not source-image pixels.
const entry: Point = { x: 560, y: 594 };

const stops: Readonly<Record<string, Point>> = {
  market: { x: 575, y: 410 },
  study: { x: 917, y: 306 },
  herbs: { x: 908, y: 474 },
  backLanes: { x: 326, y: 168 },
  bellLoft: { x: 575, y: 211 },
  forge: { x: 825, y: 153 },
  mill: { x: 192, y: 559 },
  cartersYard: { x: 401, y: 548 },
};

const residents: Readonly<Record<string, Point>> = {
  "poll-at-forge": { x: 804, y: 170 },
  "poll-at-mill": { x: 259, y: 573 },
  maren: { x: 870, y: 502 },
  sema: { x: 920, y: 344 },
  serah: { x: 600, y: 486 },
  toren: { x: 554, y: 521 },
  "orren-at-market": { x: 587, y: 330 },
  "orren-at-loft": { x: 603, y: 236 },
  brandon: { x: 305, y: 191 },
  baker: { x: 508, y: 332 },
  grocer: { x: 491, y: 411 },
  farmhand: { x: 290, y: 644 },
  cooper: { x: 241, y: 377 },
  miller: { x: 220, y: 589 },
  lamplighter: { x: 729, y: 387 },
  drover: { x: 448, y: 578 },
  gatekeeper: { x: 618, y: 652 },
  neighbor: { x: 663, y: 408 },
};

const props: Readonly<Record<string, Pick<MapImage, "x" | "y" | "width" | "height">>> = {
  "mill-cart-broken": { x: 231, y: 538, width: 34, height: 21 },
  "barn-cart-mended": { x: 413, y: 555, width: 34, height: 21 },
  "carters-yard": { x: 380, y: 546, width: 23, height: 16 },
  "maren-bed": { x: 837, y: 502, width: 20, height: 40 },
};

const lights = [
  { x: 609, y: 414, radius: 64 },
  { x: 532, y: 698, radius: 58 },
  { x: 883, y: 337, radius: 57 },
];

const effects: Readonly<Record<number, Point>> = {
  34: { x: 203, y: 89 },
  35: { x: 982, y: 534 },
  36: { x: 563, y: 380 },
  63: { x: 824, y: 51 },
};

/** Reposition only visual presentation; the Tiled map still owns stop content and gates. */
export function alignBellhollowPainting(map: TiledMap): TiledMap {
  return {
    ...map,
    hero: { ...map.hero, ...entry },
    stops: map.stops.map((stop) => ({ ...stop, ...stops[stop.id] })),
    residents: map.residents.map((resident) => ({ ...resident, ...residents[resident.name] })),
    lights: map.lights.map((light, index) => ({ ...light, ...lights[index] })),
    effects: map.effects.map((effect) => ({ ...effect, ...effects[effect.id] })),
    layers: map.layers.flatMap((layer) => {
      const images = layer.images.flatMap((image) => {
        const anchor = image.landmark && props[image.landmark];
        return anchor ? [{ ...image, ...anchor }] : [];
      });
      return images.length > 0 ? [{ ...layer, x: 0, y: 0, images }] : [];
    }),
  };
}
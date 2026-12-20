import { paintCells } from "./palette";
import type { Zone } from "./content";

import { compose, separate, traceLayers, WIDTH, HEIGHT, LEAVES, POOL, FALL } from "./maps/layers";
export { WIDTH, HEIGHT, LEAVES, POOL, CURRENT, FALL } from "./maps/layers";
export type Landscape = Zone | "spring" | "gate";
const STILL = 6;

// The painted spring cut-in uses a traced waterline at 960 px across.
function waterlines(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, scene: Landscape) {
  function paint(layer: number, d: string) {
    c.fillStyle = "rgb(" + layer + ",0,0)";
    c.fill(new Path2D(d), "evenodd");
  }
  c.save();
  if (scene === "spring") {
    c.scale(1.6, 1.6);
    paint(
      POOL,
      `M389 363 L505 345 582 333 655 337 701 330 765 328 829 345 910 357
       959 367 960 461 870 459 880 501 833 540 811 526 742 532 695 554 679 580
       786 605 774 639 551 640 594 620 506 582 395 586 355 581 343 568 431 529 490 498
       523 479 522 446 500 432 491 405 427 376 Z`,
    );
    paint(STILL, "M925 403L950 403 954 460 922 460Z M883 437L897 433 915 465 898 466Z");
    paint(FALL, "M705 254 L730 246 719 272 717 295 693 296Z M703 302 L749 305 756 341 717 342 717 316Z");
  }
  c.restore();
}

// Average the selection over a small neighbourhood. Individual pixels belong
// to a moving tuft or crown, rather than flickering independently of it.
function soften(
  input: Uint8Array,
  output: Uint8Array,
  lines: number,
  length: number,
  step: number,
  start: number,
) {
  const r = 4;
  for (let i = 0; i < lines; i++) {
    const base = i * start;
    let sum = 0;
    for (let j = -r; j < length; j++) {
      if (j + r < length) sum += input[base + (j + r) * step];
      if (j > r) sum -= input[base + (j - r - 1) * step];
      if (j >= 0) output[base + j * step] = sum / (2 * r + 1);
    }
  }
}

export function surface(width: number, height: number) {
  if (typeof OffscreenCanvas !== "undefined")
    return new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true })!;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d", { willReadFrequently: true })!;
}

export function scenery(image: CanvasImageSource, scene: Landscape, backing?: CanvasImageSource) {
  const c = surface(WIDTH, HEIGHT);
  c.drawImage(image, 0, 0, WIDTH, HEIGHT);
  const original = c.getImageData(0, 0, WIDTH, HEIGHT).data;
  if (scene !== "gate" && scene !== "spring") {
    const layers = separate(scene, original, traceLayers(c, scene));
    let behind: Uint32Array | undefined;
    if (backing) {
      c.drawImage(backing, 0, 0, WIDTH, HEIGHT);
      behind = new Uint32Array(c.getImageData(0, 0, WIDTH, HEIGHT).data.buffer);
    }
    const art = compose(layers, WIDTH * HEIGHT, behind);
    const coverage = new Uint8Array(art.layer.length);
    for (let i = 0; i < coverage.length; i++) if (art.layer[i]) coverage[i] = 255;
    const scratch = new Uint8Array(coverage.length);
    soften(coverage, scratch, HEIGHT, WIDTH, 1, WIDTH);
    soften(scratch, coverage, WIDTH, HEIGHT, WIDTH, 1);
    for (let i = 0; i < coverage.length; i++) {
      if (!art.layer[i]) continue;
      const leaf = art.layer[i] === LEAVES;
      const fade = Math.max(0, coverage[i] - (leaf ? 56 : 118)) * (leaf ? 1.32 : 1.9);
      art.weight[i] = Math.round(art.weight[i] * Math.min(1, fade / 255));
    }
    // Trace before applying the display palette so the colour masks still
    // describe the exact same leaves, rocks and waterways.
    paintCells(art.source, WIDTH);
    if (behind) paintCells(behind, WIDTH);
    return art;
  }
  c.fillStyle = "#000";
  c.fillRect(0, 0, WIDTH, HEIGHT);
  waterlines(c, scene);
  const painted = c.getImageData(0, 0, WIDTH, HEIGHT).data;
  const layer = new Uint8Array(WIDTH * HEIGHT),
    weight = new Uint8Array(layer.length),
    scratch = new Uint8Array(layer.length);
  for (let i = 0; i < layer.length; i++) {
    const j = i * 4;
    const r = original[j],
      g = original[j + 1],
      b = original[j + 2],
      kind = painted[j];
    if (kind === STILL) continue;
    if (kind >= POOL && kind <= FALL) {
      // Aerated water is pale blue or white. Select only the current
      // through the narrower gorges so rocks interrupt the flow.
      const wet = g > r + 11 && b > r + 9 && g > b * 0.78;
      const foam = r > 135 && g >= r && b > r - 4;
      if (kind === POOL || wet || foam) {
        layer[i] = kind;
        weight[i] = 255;
      }
    } else {
      const green = g > r * 0.92 && g > b * 0.94 && (g - b > 14 || g - r > 21);
      if (green) {
        layer[i] = LEAVES;
        weight[i] = 255;
      }
    }
  }
  soften(weight, scratch, HEIGHT, WIDTH, 1, WIDTH);
  soften(scratch, weight, WIDTH, HEIGHT, WIDTH, 1);
  // Include flower tips and leaf veins enclosed by greenery. Leave masonry,
  // trunks and paths still. Fade into the banks on the water side only.
  for (let i = 0; i < layer.length; i++) {
    if (!layer[i] && painted[i * 4] === 0 && weight[i] > 142 && original[i * 4 + 1] > original[i * 4 + 2])
      layer[i] = LEAVES;
    weight[i] = Math.min(
      255,
      Math.max(0, weight[i] - (layer[i] === LEAVES ? 56 : 118)) * (layer[i] === LEAVES ? 1.32 : 1.9),
    );
  }
  const source = new Uint32Array(original.buffer);
  paintCells(source, WIDTH);
  return { source, layer, weight, behind: undefined };
}

import type { Zone } from "../content";
import { braziers, campfire } from "./landmarks";

export const WIDTH = 1536,
  HEIGHT = 1024;
export const LEAVES = 1,
  POOL = 2,
  CURRENT = 3,
  FALL = 4;

// Each cutout has an independent animation setting. The decoded WebP supplies
// the colours, including all of its edge pixels, shadows and fine highlights.
const still = { motion: 0, amplitude: 0 };
const foliage = (amplitude: number) => ({ motion: LEAVES, amplitude });
const styles = {
  terrain: still,
  spring: { motion: POOL, amplitude: 1 },
  river: { motion: CURRENT, amplitude: 1 },
  waterfalls: { motion: FALL, amplitude: 1 },
  grass: foliage(0.45),
  undergrowth: foliage(0.72),
  canopy: foliage(1),
  autumn: foliage(0.94),
  blossoms: foliage(0.76),
  oak: still,
  thorns: still,
  campStone: still,
  shore: still,
  pack: still,
  hearth: still,
  palisade: still,
  bridge: still,
  torchLeft: still,
  torchRight: still,
  courtyard: still,
  altar: still,
  chestWall: still,
  columns: still,
  chest: still,
  flames: still,
};
export type Part = keyof typeof styles;
const names = Object.keys(styles) as Part[];
const index = (part: Part) => names.indexOf(part);
const terrain = index("terrain"),
  canopy = index("canopy"),
  undergrowth = index("undergrowth"),
  grass = index("grass"),
  autumn = index("autumn"),
  blossoms = index("blossoms"),
  spring = index("spring"),
  river = index("river"),
  waterfalls = index("waterfalls");

// Trace the source illustrations at half size. Later shapes take priority.
// These are selections, never replacement colours. The second channel lets
// us discard antialiased blends instead of decoding one as an unrelated ID.
export function traceLayers(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, zone: Zone) {
  c.save();
  c.fillStyle = "#000";
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.scale(2, 2);
  function cut(part: Part, path: string) {
    const id = index(part);
    c.fillStyle = `rgb(${id * 9},${(id * 73) % 255},0)`;
    c.fill(new Path2D(path), "evenodd");
  }
  function flame(x: number, y: number) {
    const u = x / 2,
      v = y / 2;
    cut("flames", `M${u - 9} ${v}l1 -19 7 -8 8 6 2 21Z`);
  }
  if (zone === "hollow") {
    cut(
      "undergrowth",
      `M0 198L173 209 256 148 380 139 508 223 590 302 768 183V331L578 398
      413 442 273 418 101 289 0 256Z`,
    );
    cut("grass", "M246 301L311 263 372 243 497 286 518 347 473 389 388 406 262 391Z");
    cut(
      "spring",
      `M581 154 L594 149 Q616 160 628 143 L625 134 645 128 685 125 723 129
      734 143 728 151 746 155 739 191 718 208 681 214 649 205 641 188 626 186
      613 183 600 188 577 176Z`,
    );
    cut(
      "waterfalls",
      "M694 71 L714 69 710 108 713 132 687 132 692 108Z M716 55 L728 53 722 67 707 70Z M722 45 L738 45 733 51 720 51Z",
    );
    cut(
      "shore",
      `M629 139Q638 129 647 139Q638 146 629 139Z
      M714 168 Q726 157 736 168 Q724 176 714 168Z M701 196 Q707 191 717 196 Q710 200 701 196Z
      M679 189 Q685 183 695 189 Q688 194 679 189Z M603 181 Q610 174 622 181 L618 185 603 184Z`,
    );
    cut(
      "oak",
      "M355 31L375 63 402 50 418 91 463 119 424 144 463 205 427 217 401 203 359 219 317 229 334 182 302 162 335 118 358 112Z",
    );
    cut("thorns", "M132 39L179 24 231 41 224 117 151 119 130 85Z");
    cut("campStone", "M445 389L454 378 470 377 478 386 466 395 450 396Z");
    cut("pack", "M419 332Q419 319 429 322L450 326 Q455 310 467 318L474 337 442 342Z");
    cut("hearth", "M374 331 Q389 312 405 330 L398 341 381 341Z");
    flame(campfire.x, campfire.y);
  } else if (zone === "watch") {
    cut("undergrowth", "M0 74H302V351L205 321 30 261Z M480 157H768V355L567 342 473 319Z");
    cut(
      "grass",
      "M57 102H190L170 145 91 146Z M126 276L233 259 260 317 179 323Z M515 267L593 258 621 285 614 310 538 322Z",
    );
    cut(
      "autumn",
      `M0 112H41L94 248 67 283 0 261Z M0 350L68 335 153 381 119 452H0Z
      M199 33L234 0H318L281 39 219 46Z M223 63L283 51 330 83 307 120 232 118Z
      M232 194L266 158 304 181 311 213 245 217Z M502 141L552 112 547 74 566 32
      625 3 668 56 640 84 685 115 650 148 603 130 603 168 566 185Z M705 118L754 72H768V147Z
      M615 306L683 242 768 232V341L696 352 627 344Z M543 397L643 362 714 413 703 485
      613 511 511 491 502 451Z`,
    );
    cut(
      "river",
      `M344 0H445L436 89 433 188 423 226 407 257 306 257 312 204 321 146 323 87 338 74Z
      M303 319H429L412 365 435 416 418 480 412 512 309 512 292 429 290 354Z`,
    );
    cut("waterfalls", "M394 325L413 322 406 376 386 374Z M354 142L375 136 369 165 348 162Z");
    cut(
      "bridge",
      `M239 257L254 257 257 243 275 243 280 257 486 257 487 243 507 243 510 257 524 257
      524 316 507 316 507 367 484 361 481 341 457 319 307 319 279 343 275 364 254 365 254 318 239 318Z`,
    );
    cut("palisade", "M0 57L72 12 163 14 185 36 218 43 215 93 151 104 79 102 0 91Z");
    cut("torchLeft", "M46 79H70V104H46Z");
    cut("torchRight", "M157 79H181V104H157Z");
    for (const { x, y } of braziers) flame(x, y);
  } else {
    cut("undergrowth", "M147 122L336 74 514 111 645 232 594 384 454 416 273 402 133 303Z");
    cut("grass", "M215 234H578L680 249 601 316 516 325 420 405 249 347Z");
    cut(
      "river",
      `M14 90L57 104 117 126 148 165 117 226 159 258 160 301 117 334 130 355 190 399
      145 455 95 455 97 399 34 351 81 322 112 274 67 233 58 189 79 165 49 143Z`,
    );
    cut("spring", "M627 158L687 158 660 169 638 170 630 179 601 178Z M588 205L635 201 604 216Z");
    cut(
      "waterfalls",
      "M699 65H711L709 88 696 90Z M685 96L701 94 699 106 681 107Z M658 116L685 115 683 155 669 163 646 160Z M618 180L635 179 630 204 611 205Z",
    );
    cut(
      "courtyard",
      `M346 142H427L445 227 479 244 498 276 491 305 456 336 401 349
      378 351 303 331 274 315 272 269 292 250 331 228Z
      M383 347L411 347 429 377 417 401 377 422 370 440 403 475 402 512 355 512 353 479 325 443 330 423 380 385Z`,
    );
    cut("altar", "M332 36L366 9 405 7 441 37 437 139 341 140Z");
    cut(
      "columns",
      `M238 185H257V224H238Z M534 159H557V225H534Z M514 248H534V286H514Z
      M247 280H269V351H247Z M151 171H166V221H151Z M183 170H201V219H183Z`,
    );
    cut(
      "chestWall",
      `M636 226L641 221 641 206 652 211 674 199 678 199 678 190
      694 192 706 195 710 203 716 200 730 203 732 218 739 219 737 231 726 234
      722 228 699 218 679 214 650 230 645 236 636 233Z`,
    );
    cut("chest", "M670 222L678 213 698 216 704 222 701 240 670 236Z");
  }
  c.restore();
  return c.getImageData(0, 0, WIDTH, HEIGHT).data;
}

function select(zone: Zone, marks: Uint8ClampedArray, rgba: Uint8ClampedArray, j: number) {
  const id = marks[j] / 9;
  // Unmarked forest is selected by hue, so bark and stone stay anchored.
  const area = Number.isInteger(id) && marks[j + 1] === (id * 73) % 255 ? id : terrain;
  const r = rgba[j],
    g = rgba[j + 1],
    b = rgba[j + 2];
  if (area === spring || area === waterfalls || area === river) {
    const water = g > r + 11 && b > r + 9 && g > b * (zone === "ruins" ? 0.49 : 0.78);
    const foam = r > 135 && g >= r && b > r - 4;
    return area === spring || water || foam ? area : terrain;
  }
  if (area !== terrain && area !== grass && area !== undergrowth && area !== autumn) return area;
  // Include the gold tips in a copper crown so the whole tuft moves together.
  if (area === autumn && r > 105 && r > g * 1.03 && g > b * 1.25) return autumn;
  if (zone === "ruins" && b > r + 25 && r > g * 1.22) return blossoms;
  if (g > r * 0.92 && g > b * 0.94 && (g - b > 14 || g - r > 21))
    return area === grass || area === undergrowth ? area : canopy;
  return terrain;
}

// Sparse RGBA cutouts. Each source pixel belongs to exactly one layer, so
// even the edge of a single leaf can be recomposed without alpha rounding.
// Only store occupied pixels and their destination in the original artwork.
export type Cutout = {
  part: Part;
  motion: number;
  amplitude: number;
  positions: Uint32Array;
  pixels: Uint32Array;
};
export function separate(zone: Zone, rgba: Uint8ClampedArray, marks: Uint8ClampedArray): Cutout[] {
  const n = rgba.length / 4,
    ids = new Uint8Array(n),
    count = new Uint32Array(names.length);
  for (let i = 0; i < n; i++) {
    const id = select(zone, marks, rgba, i * 4);
    ids[i] = id;
    count[id]++;
  }
  const layers = names.map((part, id) => ({
    part,
    ...styles[part],
    positions: new Uint32Array(count[id]),
    pixels: new Uint32Array(count[id]),
  }));
  const source = new Uint32Array(rgba.buffer, rgba.byteOffset, n);
  for (let i = 0; i < n; i++) {
    const id = ids[i],
      k = --count[id],
      layer = layers[id];
    layer.positions[k] = i;
    layer.pixels[k] = source[i];
  }
  return layers.filter((l) => l.pixels.length);
}

// The backing plate is stationary. A complete stack replaces it pixel for
// pixel, while an omitted cutout exposes the scenery directly below it.
export function compose(layers: Cutout[], size = WIDTH * HEIGHT, behind?: Uint32Array) {
  if (behind && behind.length !== size) throw new Error("Mismatched field dimensions");
  const source = behind ? behind.slice() : new Uint32Array(size),
    layer = new Uint8Array(size),
    weight = new Uint8Array(size);
  for (const { positions, pixels, motion, amplitude } of layers) {
    const amount = Math.round(255 * amplitude);
    for (let j = 0; j < positions.length; j++) {
      const i = positions[j];
      source[i] = pixels[j];
      layer[i] = motion;
      weight[i] = amount;
    }
  }
  return { source, layer, weight, behind };
}

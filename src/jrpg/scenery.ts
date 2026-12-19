import type { Zone } from "./content";

export type Landscape = Zone | "spring" | "gate";
export const WIDTH = 1536,
  HEIGHT = 1024;
export const LEAVES = 1,
  POOL = 2,
  CURRENT = 3,
  FALL = 4;
const AUTUMN = 5,
  STILL = 6;

// Waterlines are traced at half size (960 px across for the spring close-up).
// Cut around the bridge, shore rocks and lily pads before softening the edges.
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
  } else {
    c.scale(2, 2);
    if (scene === "hollow") {
      paint(
        POOL,
        `M581 154 L594 149 Q616 160 628 143 L625 134 645 128 685 125 723 129
        734 143 728 151 746 155 739 191 718 208 681 214 649 205 641 188 626 186
        613 183 600 188 577 176Z
        M630 139 Q638 131 646 139 Q636 144 630 139Z
        M714 168 Q726 157 736 168 Q724 176 714 168Z
        M701 196 Q707 191 717 196 Q710 200 701 196Z
        M679 189 Q685 183 695 189 Q688 194 679 189Z
        M603 181 Q610 174 622 181 L618 185 603 184Z`,
      );
      paint(
        FALL,
        "M694 71 L714 69 710 108 713 132 687 132 692 108Z M716 55 L728 53 722 67 707 70Z M722 45 L738 45 733 51 720 51Z",
      );
      paint(
        STILL,
        "M629 139Q638 129 647 139Q638 146 629 139Z M375 330 Q390 292 405 330 L398 341 381 341Z M420 332 Q420 322 428 322 L450 326 Q455 310 467 318 L474 337 442 342Z",
      );
    } else if (scene === "watch") {
      paint(
        CURRENT,
        `M344 0H445L436 89 433 188 423 226 407 257 306 257 312 204 321 146 323 87 338 74Z
         M303 319H429L412 365 435 416 418 480 412 512 309 512 292 429 290 354Z`,
      );
      paint(
        AUTUMN,
        `M0 112H41L94 248 67 283 0 261Z M0 350L68 335 153 381 119 452H0Z
        M199 33L234 0H318L281 39 219 46Z M223 63L283 51 330 83 307 120 232 118Z
        M232 194L266 158 304 181 311 213 245 217Z M502 141L552 112 547 74 566 32
        625 3 668 56 640 84 685 115 650 148 603 130 603 168 566 185Z M705 118L754 72H768V147Z
        M615 306L683 242 768 232V341L696 352 627 344Z M543 397L643 362 714 413 703 485
        613 511 511 491 502 451Z`,
      );
      paint(STILL, "M32 47H191V102H32Z M240 258H524V319H240Z");
      paint(FALL, "M394 325L413 322 406 376 386 374Z M354 142L375 136 369 165 348 162Z");
    } else if (scene === "ruins") {
      paint(
        CURRENT,
        `M14 90L57 104 117 126 148 165 117 226 159 258 160 301 117 334 130 355 190 399
        145 455 95 455 97 399 34 351 81 322 112 274 67 233 58 189 79 165 49 143Z`,
      );
      paint(
        FALL,
        "M699 65H711L709 88 696 90Z M685 96L701 94 699 106 681 107Z M658 116L685 115 683 155 669 163 646 160Z M618 180L635 179 630 204 611 205Z",
      );
      paint(
        STILL,
        `M346 142H427L445 227 479 244 498 276 491 305 456 336 401 349
        378 351 303 331 274 315 272 269 292 250 331 228Z
        M342 105H436V141H342Z M383 347L411 347 429 377 417 401 377 422 370 440 403 475 402 512 355 512 353 479 325 443 330 423 380 385Z`,
      );
      paint(POOL, "M627 158L687 158 660 169 638 170 630 179 601 178Z M588 205L635 201 633 211 604 216Z");
    }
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

export function scenery(image: CanvasImageSource, scene: Landscape) {
  const c = surface(WIDTH, HEIGHT);
  c.drawImage(image, 0, 0, WIDTH, HEIGHT);
  const original = c.getImageData(0, 0, WIDTH, HEIGHT).data;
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
      const wet = g > r + 11 && b > r + 9 && g > b * (scene === "ruins" ? 0.49 : 0.78);
      const foam = r > 135 && g >= r && b > r - 4;
      if (kind === POOL || wet || foam) {
        layer[i] = kind;
        weight[i] = 255;
      }
    } else {
      const green = g > r * 0.92 && g > b * 0.94 && (g - b > 14 || g - r > 21);
      const autumn = kind === AUTUMN && r > 105 && r > g * 1.25 && g > b * 1.25;
      if (green || autumn || (scene === "ruins" && b > r + 25 && r > g * 1.22)) {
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
  return { source: new Uint32Array(original.buffer), layer, weight };
}

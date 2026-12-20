import type { Hero } from "./content";

// Hand-picked ramps for the world and portraits.
// Cool shadows keep silhouettes distinct from the warm trails and foliage.
const ramps = [
  "111128 201b34 302849 474064 61587c 80799a a39db2 cbc4d1 eee6df",
  "151a30 232640 333953 48556b 657587 82919c a4b2b8 c5d1cb e6ede0",
  "25182c 382231 513039 70413e 92574a b37355 d78e62 efa875 f7c39a",
  "322333 473036 634139 84543d a87050 c18c62 dea870 edc184 ffdba5",
  "492235 753143 a43d40 c94c39 e96a3b f69240 ffb850 ffe486 fff4c9",
  "33213c 5e3354 8c455c bf5964 df7873 f19683 f9b590 ffd8ac fff0cf",
  "17213b 222d47 254260 326377 49818b 50ad9d 84c6b0 b1e1c5 ecf7d1",
  "112039 163146 19475b 126077 198294 24a5b0 47cbcd 86eee0 d8fff0",
  "151d34 16323e 15474a 19635a 1f8267 31a27a 50bf87 85dda3 beeead",
  "182638 193940 204e43 276742 3a8142 519943 75b348 a1cd56 cde974",
  "243139 2d463b 3e5d39 557936 739039 94aa3d b5c747 d6de5d f5ee85",
  "383033 554735 6d6038 8e7c36 b59a3a d4b744 ebd24e f9ea76 fff99e",
  "211c40 322858 453778 5c4798 785bb4 946bc6 b38ade d4acf3 f5d8ff",
  "142643 18385d 234b75 306993 408db6 58b1d7 82d7f1 afeafd ecffff",
];
const colours = ramps.flatMap((row) => row.split(" ")).map((hex) => parseInt(hex, 16));
const table = new Uint32Array(32768);

// Build each colour entry only once. Reduce high-frequency texture noise
// before mapping a colour to its nearest swatch. Never dither moving art.
function ink(r: number, g: number, b: number) {
  const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
  if (table[key]) return table[key];
  r = (r & 248) + 4;
  g = (g & 248) + 4;
  b = (b & 248) + 4;
  let best = Infinity,
    value = 0;
  for (const rgb of colours) {
    const dr = (rgb >> 16) - r,
      dg = ((rgb >> 8) & 255) - g,
      db = (rgb & 255) - b;
    const error = 3 * dr * dr + 4 * dg * dg + 2 * db * db;
    if (error < best) {
      best = error;
      value = 0xff000000 | ((rgb & 255) << 16) | (rgb & 0xff00) | (rgb >> 16);
    }
  }
  table[key] = value;
  return value;
}

// Map pixels stay in the original coordinate system for the collision
// outlines and animation masks. Each 2×2 cell shares a single swatch.
export function paintCells(pixels: Uint32Array, width: number) {
  // Smooth low-contrast grain within a colour cluster while preserving
  // sharp transitions at the edge of a path, tree or building.
  const cells = new Uint32Array(pixels.length / 4);
  let index = 0;
  for (let y = 0; y < pixels.length; y += 2 * width) {
    for (let i = y; i < y + width; i += 2) {
      const a = pixels[i],
        b = pixels[i + 1],
        c = pixels[i + width],
        d = pixels[i + width + 1];
      const rb = ((a & 0xff00ff) + (b & 0xff00ff) + (c & 0xff00ff) + (d & 0xff00ff)) >>> 2;
      const g = ((a & 0xff00) + (b & 0xff00) + (c & 0xff00) + (d & 0xff00)) >>> 10;
      cells[index++] = (rb & 0xff00ff) | (g << 8);
    }
  }
  index = 0;
  const stride = width / 2;
  for (let y = 0; y < pixels.length; y += 2 * width) {
    for (let i = y; i < y + width; i += 2, index++) {
      const tone = cells[index];
      const r = tone & 255,
        g = (tone >> 8) & 255,
        b = tone >> 16;
      let red = r * 3,
        green = g * 3,
        blue = b * 3,
        total = 3;
      if (index >= stride && index < cells.length - stride && i % width && i % width < width - 2) {
        for (let k = -1; k <= 1; k++)
          for (let l = -1; l <= 1; l++) {
            if (!k && !l) continue;
            const v = cells[index + k * stride + l],
              vr = v & 255,
              vg = (v >> 8) & 255,
              vb = v >> 16;
            if (Math.abs(g - vg) + Math.abs(r - vr) + Math.abs(b - vb) > 94) continue;
            red += vr;
            green += vg;
            blue += vb;
            total++;
          }
      }
      const swatch = ink(red / total, green / total, blue / total);
      pixels[i] = pixels[i + 1] = pixels[i + width] = pixels[i + width + 1] = swatch;
    }
  }
}

// The character sheets already contain linework. Keep the artist's internal
// shadows and break the outer contour where light catches the silhouette.
// Small ramps give each fabric a readable midtone even at walking scale.
export type Character = Lowercase<Hero> | "sentry";
function ramp(hex: string) {
  return hex.split(" ").map((value) => {
    const rgb = parseInt(value, 16);
    return 0xff000000 | ((rgb & 255) << 16) | (rgb & 0xff00) | (rgb >> 16);
  });
}

const chestnut = ramp("2c203d 49243b 663045 8c4143 b4593e d87847 f8a657 ffd187");
const ochre = ramp("40253e 60334b 8e4943 b7653c e48b39 ffb93f ffdf6c fff0af");
const leather = ramp("281d38 43283d 5e3740 81453d a35b40 c47949 e8a262 ffd396");
const crimson = ramp("4b2243 7d2543 a92b43 d93639 f34c32 ff7544 ff9e55 ffdd86");
const indigo = ramp("252340 32365a 414e78 58699a 788cba 9badcf c1d0e0 f5efe7");
const sea = ramp("202644 253c59 225575 256e86 378b99 55a9ac 84c4b8 d9efd2");
const sage = ramp("38263c 4d3a45 63513e 82703e 9d8d3f beae56 e3cf76 ffe99a");
const face = ramp("9b4446 c45c48 df7951 f3945a ffa96f ffc389 ffda9e ffebc8");
const plum = ramp("241e36 392844 4c334c 684353 835565 aa736e cf946f f1bd89");

// Select a fabric by the hue of its original paint rather than position.
// That keeps the scarf and sleeves consistent during turns and attacks.
function dye(who: Character, r: number, g: number, b: number, level: number, minimum: number) {
  const value = (r * 2 + g * 3 + b) / 6;
  let tones = leather,
    rank = who === "sentry" ? (value - 14) / 16 : (value - 20) / 19;
  if (r > 180 && g > 121 && b > 82 && r - g < 108) {
    tones = face;
    rank = (g - 92) / 19;
  } else if (who === "kestrel" && r < g * 1.23 && b > g * 0.7 && g > 39 && b < g * 1.22) {
    tones = sea;
    rank = (value - 26) / 17;
  } else if (g + 5 >= r && b + 6 >= g) {
    tones = indigo;
    rank = (value - 24) / 18;
  } else if (b >= g * 1.02 || (value < 65 && r - g < 19)) {
    tones = plum;
    rank = (value - 18) / 18;
  } else if (who === "sentry" && r > g * 1.72 && b > g * 0.66 && r > 75) {
    tones = chestnut;
    rank = (value - 18) / 16;
  } else if (who === "kestrel" && r > g * 2.13 && g - b < r * 0.14 && r > 77) {
    tones = crimson;
    rank = (r - 75) / 23;
  } else if (g > b * 2.05 && r > g * 1.2) {
    tones = ochre;
    rank = (value - 42) / 21;
  } else if (who === "wren" && g > b * 1.25 && r < g * 1.46) {
    tones = sage;
    rank = (value - 35) / 18;
  } else if (who !== "sentry" && r > 1.45 * g && g < 120) {
    tones = chestnut;
    rank = (value - 20) / 18;
  }
  const step = Math.round(rank + level);
  return tones[Math.max(minimum, Math.min(tones.length - 1, step))];
}

export type Crop = readonly [number, number, number, number];
const sprites = new WeakMap<CanvasImageSource, Map<string, HTMLCanvasElement>>();

// Area-sample each original pose once, then lock its alpha contour and
// colours to the game grid. This also covers the twelve articulated poses.
export function sprite(
  input: HTMLCanvasElement | HTMLImageElement | ImageBitmap,
  bounds: Crop,
  height: number,
  style: Character | "portrait",
) {
  const [x, y, right, bottom] = bounds;
  const key = [...bounds, height, style].join(",");
  let sheet = sprites.get(input);
  if (!sheet) {
    sheet = new Map();
    sprites.set(input, sheet);
  }
  const ready = sheet.get(key);
  if (ready) return ready;
  const cell = document.createElement("canvas");
  cell.width = Math.max(1, Math.round((height * (right - x)) / (bottom - y)));
  cell.height = height;
  const ctx = cell.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(input, x, y, right - x, bottom - y, 0, 0, cell.width, height);
  const data = ctx.getImageData(0, 0, cell.width, height);
  const pixels = new Uint32Array(data.data.buffer);
  const raw = data.data.slice();
  const opaque = (i: number) => raw[i * 4 + 3] >= 100;
  for (let i = 0; i < pixels.length; i++) {
    if (!opaque(i)) {
      pixels[i] = 0;
      continue;
    }
    const left = i % cell.width ? i - 1 : -1;
    const right = (i + 1) % cell.width ? i + 1 : -1;
    const up = i - cell.width,
      down = i + cell.width;
    const r = raw[4 * i],
      g = raw[4 * i + 1],
      b = raw[4 * i + 2];
    // Sharpen local folds without averaging across a transparent edge.
    let red = 0,
      green = 0,
      blue = 0,
      count = 0;
    for (const j of [left, right, up, down]) {
      if (!opaque(j)) continue;
      red += raw[4 * j];
      green += raw[4 * j + 1];
      blue += raw[4 * j + 2];
      count++;
    }
    if (style === "portrait") {
      const lift = (v: number, sum: number) =>
        Math.min(255, Math.max(0, v * 1.16 + (count ? (v - sum / count) * 0.48 : 0) + 3));
      pixels[i] = ink(lift(r, red), lift(g, green), lift(b, blue));
      continue;
    }
    const contrast = count ? (r + 2 * g + b - (red + 2 * green + blue) / count) / 4 : 0;
    const accent = Math.min(0.85, Math.max(-0.85, contrast / 54));
    // The top and left edges pick up the key light. Reserve the darkest
    // swatch for details inside the pose, such as eyes and seams.
    const minimum = !opaque(up) || !opaque(left) ? 2 : count < 4 ? 1 : 0;
    pixels[i] = dye(style, r, g, b, accent, minimum);
  }
  ctx.putImageData(data, 0, 0);
  sheet.set(key, cell);
  return cell;
}

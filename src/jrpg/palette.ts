// Shared hand-picked ramps for the world, portraits and character sprites.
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

export type Crop = readonly [number, number, number, number];
const sprites = new WeakMap<CanvasImageSource, Map<string, HTMLCanvasElement>>();

// Area-sample each original pose once, then lock its alpha contour and
// colours to the game grid. This also covers the twelve articulated poses.
export function sprite(
  input: HTMLCanvasElement | HTMLImageElement | ImageBitmap,
  bounds: Crop,
  height: number,
  outline = true,
) {
  const [x, y, right, bottom] = bounds;
  const key = [...bounds, height, outline].join(",");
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
  const rgba = data.data;
  const pixels = new Uint32Array(rgba.buffer);
  const raw = rgba.slice();
  const alpha = Uint8Array.from(pixels, (c) => c >>> 24);
  for (let i = 0; i < pixels.length; i++) {
    if (alpha[i] < 100) {
      pixels[i] = 0;
      continue;
    }
    const edge =
      outline &&
      (alpha[i] < 195 ||
        alpha[i - 1] < 100 ||
        alpha[i + 1] < 100 ||
        alpha[i - cell.width] < 100 ||
        alpha[i + cell.width] < 100);
    // Pull the lit side of the face, hair and clothing out of shadow.
    // Keep the outline dark and keep transparent texels out of the average.
    const lift = (channel: number) => {
      const v = raw[i * 4 + channel];
      let total = 0,
        count = 0;
      for (const j of [i - 1, i + 1, i - cell.width, i + cell.width])
        if (alpha[j] > 100) {
          total += raw[j * 4 + channel];
          count++;
        }
      const contrast = count ? (v - total / count) * 0.48 : 0;
      return Math.min(255, Math.max(0, v * 1.16 + contrast + 3));
    };
    pixels[i] = edge ? 0xff271222 : ink(lift(0), lift(1), lift(2));
  }
  ctx.putImageData(data, 0, 0);
  sheet.set(key, cell);
  return cell;
}

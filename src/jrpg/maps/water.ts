import { WIDTH as W, HEIGHT as H, FALL, CURRENT, POOL } from "../scenery.ts";
import { Brush, noise, ramp, pick, random, TAU } from "./brush.ts";
import { springFall, courtFalls } from "./landmarks.ts";
import { rock } from "./stone.ts";
import { fern } from "./woods.ts";

const lagoon = ramp("0c273d 0a3a51 075365 006e73 008884 10a69a 39c3ab 6cd9bb a2edcc cbf6d6 edfff1");
const rapids = ramp("0c2136 0b354a 104c5d 186475 217b83 3f9692 64b0a5 83cfbc b0e5d2 dbfff0 f6ffff");
const creek = ramp("0a1e33 0a2e4b 0b4260 00577a 057096 1587ab 45a6bc 7ac4cf 9de7ed c3faf5 efffff");
type Distance = (x: number, y: number) => number;

// The same shoreline controls colour, foam, and moving pixels. Horizontal
// breaks in the reflections contrast with the vertical rush of the falls.
function basin(
  p: Brush,
  shore: Distance,
  current: boolean,
  bounds: [number, number, number, number],
  palette = lagoon,
) {
  const [x0, y0, x1, y1] = bounds;
  const r = random(x0 + y0);
  p.motion = current ? CURRENT : POOL;
  for (let y = y0; y < Math.min(y1, H); y++)
    for (let x = x0; x < Math.min(x1, W); x++) {
      const d = shore(x, y) + (noise(x, y * 1.6, 22) - 0.5) * 12 + (noise(x, y * 2, 6) - 0.5) * 4;
      if (d > 0) continue;
      const near = Math.max(0, 1 + d / 29);
      const ripple = noise(x + y * 0.45, y * 3.5, 16),
        v = noise(x - y * 0.26, y * 1.4, 63);
      const sun = palette === lagoon ? (y - y0) / 100 : 0;
      const n = 1 + sun + v * 2.75 + ripple * 1.55 + near * 2.5;
      const crest = noise(x, y * 2, 20) + noise(x + 35, y * 2, 9) * 0.6;
      const sparkle = Math.abs(crest - 0.87) < 0.053 && ripple > 0.48;
      const white = d > -2 || (Math.abs(d + 8) < 0.9 && ripple > 0.38);
      p.dot(x, y, pick(palette, n + (white ? 3 : sparkle ? 2.2 : 0)));
    }
  for (let i = 0; i < ((x1 - x0) * (y1 - y0)) / 81; i++) {
    const x = Math.floor(x0 + r(x1 - x0)),
      y = Math.floor(y0 + r(y1 - y0));
    if (shore(x, y) > -12) continue;
    p.box(x, y, 2 + r(8), 1 + r(1.2), pick(palette, 4 + r(6)));
    if (r() < 0.04) {
      p.box(x, y - 3, 1, 7, palette[9]);
      p.box(x - 2, y, 5, 1, palette[10]);
    }
  }
  p.motion = 0;
}

function cascade(p: Brush, x: number, y: number, w: number, h: number) {
  const r = random(x + y);
  p.motion = FALL;
  for (let j = 0; j < h; j++) {
    const t = j / h;
    const shift = (1 - Math.sqrt(t)) * w * 0.33;
    for (let i = -w / 2; i < w / 2; i++) {
      const u = i + Math.sin(8 * t + i * 0.3) * 1.2;
      const a = noise(u * 3, 0, 9) * 5 + noise(u * 4, j, 23) * 4;
      const v = 1 + a + (t < 0.1 ? 3 : 0) + Math.pow(t, 6) * 4 + r(0.7);
      p.dot(x + i + shift, y + j - h, pick(creek, v));
    }
  }
  p.motion = POOL;
  for (let i = 0; i < w * 3; i++) {
    const u = (r() - r()) * w,
      v = r(12) - 7 - u * u * 0.002;
    p.oval(x + u, y + v, 1 + r(5), 1 + r(2), pick(creek, 7 + r(4)));
  }
  for (let i = 0; i < 35; i++) p.box(x - w * 0.6 + r(w * 1.2), y - r(23), 2, 2, 0xe2ffff);
  p.light(x, y - 4, w * 1.7, 32, 0xc3fcff, 0.42);
  p.motion = 0;
}

export function spring(p: Brush) {
  const bank = (x: number, y: number) => (Math.hypot((x - 1343) / 162, (y - 331) / 95) - 1) * 114;
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 10; i++) {
      const x = 1167 + i * 39,
        y = 209 + 54 * j + Math.pow((x - 1353) / 165, 2) * 70;
      rock(p, x, y, 32, 100 + 34 * Math.sin(i * 13), true, -1);
    }
  basin(p, bank, false, [1160, 225, 1520, 433]);
  for (const [x, y, w] of [
    [1198, 332, 33],
    [1221, 300, 27],
    [1250, 281, 21],
    [1275, 282, 16],
    [1453, 356, 22],
    [1414, 398, 10],
    [1488, 298, 21],
    [1502, 342, 19],
    [1240, 377, 14],
  ]) {
    rock(p, x, y, w, w * 0.86, w > 20);
  }
  rock(p, 1453, 135, 57, 100, true, -1);
  cascade(p, 1452, 112, 27, 59);
  cascade(p, 1420, 149, 34, 40);
  cascade(p, springFall.x, springFall.y, springFall.width, springFall.height);
  fern(p, 1364, 153, 1.25);
  fern(p, 1231, 312, 1.3);
  p.light(1323, 380, 104, 65, 0x60ffb9, 0.22);
}

export const watchRiver = (y: number) => 748 + 48 * Math.sin(y * 0.008 + 1.3) - y * 0.042;
export const ruinsRiver = (y: number) => 181 + 63 * Math.sin(y * 0.024 + 1.95) + 29 * Math.sin(y * 0.009);

export function gorge(p: Brush) {
  const r = random(763);
  for (let y = -90; y < H + 140; y += 74) {
    for (const side of [-1, 1]) {
      for (let i = 3; i >= 0; i--) {
        const x = watchRiver(y) + side * (116 + i * 40 + r(28));
        const h = 85 + r(115);
        rock(p, x, y - i * 8, 35 + r(24), h, true, -1.6 + i * 0.36);
        if (r() < 0.46) fern(p, x, y - i * 8 - h * 0.8, 1.2, -1);
      }
    }
  }
  const bank = (x: number, y: number) => Math.abs(x - watchRiver(y)) - 101 - 15 * Math.sin(y * 0.04);
  basin(p, bank, true, [495, 0, 945, H], rapids);
  for (let y = -30; y < 1050; y += 52 + r(65)) {
    if (y > 493 && y < 670) continue;
    const cx = watchRiver(y) + (r() > 0.5 ? 1 : -1) * (24 + r(57));
    const w = 13 + r(35);
    rock(p, cx, y, w, w * 0.78, true, -1);
    p.motion = CURRENT;
    for (let j = 0; j < 270; j++) {
      const a = r(Math.PI),
        u = Math.cos(a) * w * 1.22,
        v = Math.sin(a) * w * 0.48;
      p.box(cx + u + r(6), y + v - r(8) - 7, 1 + r(5), 1 + r(3), pick(rapids, 6 + r(5)));
    }
    p.motion = 0;
    p.light(cx, y + 8, 112, 49, 0xb8faff, 0.33);
  }
  for (const [cx, y] of [
    [793, 137],
    [689, 357],
    [775, 727],
    [689, 974],
  ]) {
    rock(p, cx + 14, y - 46, 58, 47, true, -1);
    cascade(p, cx, y, 44, 72);
  }
}

export function courtStreams(p: Brush) {
  const bank = (x: number, y: number) => Math.abs(x - ruinsRiver(y)) - 55 - 18 * Math.cos(y * 0.043);
  basin(p, bank, true, [0, 0, 380, H], creek);
  const r = random(6736);
  for (let i = 0; i < 42; i++) {
    const y = r(980),
      x = ruinsRiver(y) + (i % 2 ? 1 : -1) * (55 + r(12));
    rock(p, x, y, 17 + r(20), 22 + r(26), true, -1);
    if (i % 5 === 0)
      for (let j = 0; j < 8; j++) {
        const u = ruinsRiver(y) + r(50) - 25,
          v = y + r(19);
        p.oval(u, v, 6, 3, 0x15394b);
        p.oval(u, v - 2, 6, 3, 0x7dba49);
        p.box(u - 3, v - 4, 4, 2, 0xcfe953);
        if (j === 0) p.oval(u, v - 5, 3, 2, 0xffccc8);
      }
  }
  for (const { x, y, width: w, height: h } of courtFalls) {
    for (const k of [-1, 1]) rock(p, x + k * w * 0.86, y, 32, h + 13, true, -1);
    const cx = x - w * 0.42;
    for (let i = 0; i < 7; i++) rock(p, cx - 65 + i * 21, y + 49 + Math.sin(i * 2) * 9, 24, 38, true, -0.64);
    basin(
      p,
      (u, v) => Math.hypot((u - cx) * 0.35, v - y - 12) - 24,
      false,
      [Math.floor(cx - 88), y - 12, Math.ceil(cx + 86), y + 42],
      creek,
    );
    cascade(p, x, y, w, h);
  }
}

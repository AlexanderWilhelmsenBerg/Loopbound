import { WIDTH as W, HEIGHT as H } from "../scenery.ts";

export type XY = [number, number];
export type Ramp = number[];
export const ramp = (colors: string) => colors.split(" ").map((hex) => parseInt(hex, 16));
export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const TAU = Math.PI * 2;
export function tint(a: number, b: number, t: number) {
  t = clamp(t);
  return (
    (((a >> 16) * (1 - t) + (b >> 16) * t) << 16) |
    ((((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t) << 8) |
    ((a & 255) * (1 - t) + (b & 255) * t)
  );
}
export const pick = (p: Ramp, n: number) => p[Math.max(0, Math.min(p.length - 1, Math.floor(n)))];

// Local seeds keep changes to one clump of leaves from moving the rest of the forest.
export function random(seed: number) {
  return (n = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (n * seed) / 4294967296;
  };
}
function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(x: number, y: number, scale: number) {
  x /= scale;
  y /= scale;
  const i = Math.floor(x),
    j = Math.floor(y);
  let u = x - i,
    v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return (
    (1 - v) * ((1 - u) * hash(i, j) + u * hash(i + 1, j)) +
    v * ((1 - u) * hash(i, j + 1) + u * hash(i + 1, j + 1))
  );
}

// Flat pixel colours, plus a parallel material plane. A later stroke replaces
// both planes, so a stone sitting in a stream never inherits the current.
export class Brush {
  color = new Uint32Array(W * H);
  material = new Uint8Array(W * H);
  motion = 0;

  dot(x: number, y: number, c: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < W && y < H) {
      const i = y * W + x;
      this.color[i] = c;
      this.material[i] = this.motion;
    }
  }
  box(x: number, y: number, w: number, h: number, c: number) {
    const x0 = Math.max(0, Math.round(x)),
      x1 = Math.min(W, Math.round(x + w)),
      y1 = Math.min(H, Math.round(y + h));
    if (x0 >= x1) return;
    for (let v = Math.max(0, Math.round(y)); v < y1; v++) {
      const i = v * W;
      this.color.fill(c, i + x0, i + x1);
      this.material.fill(this.motion, i + x0, i + x1);
    }
  }
  oval(x: number, y: number, w: number, h: number, c: number) {
    h = Math.max(1, Math.round(h));
    for (let i = -h; i <= h; i++) {
      const dx = Math.round(w * Math.sqrt(1 - (i / (h + 0.4)) ** 2));
      this.box(x - dx, y + i, 2 * dx + 1, 1, c);
    }
  }
  light(x: number, y: number, w: number, h: number, c: number, alpha: number, soft = true) {
    x = Math.round(x);
    y = Math.round(y);
    w = Math.round(w);
    h = Math.round(h);
    for (let v = Math.max(0, y - h); v <= Math.min(H - 1, y + h); v++) {
      const yy = ((v - y) / h) ** 2;
      for (let u = Math.max(0, x - w); u <= Math.min(W - 1, x + w); u++) {
        const d = 1 - ((u - x) / w) ** 2 - yy;
        if (d > 0) {
          const i = v * W + u;
          this.color[i] = tint(this.color[i], c, alpha * (soft ? d * d : 1));
        }
      }
    }
  }
  shadow(x: number, y: number, rx: number, ry: number) {
    this.light(x + 3, y + 2, rx * 1.25, ry * 1.5, 0x07152a, 0.5);
    this.light(x + 2, y, rx, ry, 0x08152a, 0.34, false);
  }
  stroke(points: XY[], c: number, size = 1) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [u, v] = points[i];
      const n = Math.max(Math.abs(u - x), Math.abs(v - y), 1);
      for (let k = 0; k <= Math.ceil(n); k++) {
        const t = Math.min(1, k / n),
          a = x + (u - x) * t,
          b = y + (v - y) * t;
        if (size <= 1) this.dot(a, b, c);
        else this.box(a - size / 2, b - size / 2, size, size, c);
      }
    }
  }
  poly(points: XY[], c: number) {
    const ys = points.map((p) => p[1]),
      top = Math.max(0, Math.floor(Math.min(...ys))),
      bottom = Math.min(H, Math.ceil(Math.max(...ys)));
    for (let y = top; y < bottom; y++) {
      const edges: number[] = [];
      let [x0, y0] = points[points.length - 1];
      for (const [x1, y1] of points) {
        if (y1 > y !== y0 > y) edges.push(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0));
        x0 = x1;
        y0 = y1;
      }
      edges.sort((a, b) => a - b);
      for (let k = 0; k < edges.length; k += 2) this.box(edges[k], y, edges[k + 1] - edges[k], 1, c);
    }
  }
}

import { groves, type Plant } from "./maps/groves";
import { WIDTH, HEIGHT, LEAVES, type Landscape } from "./scenery";
import { mix, visible, type Art, type Brush, type Screen } from "./pixels";

// Radii in map pixels. The large shapes are sprays of foliage. Each one
// carries small, independently timed tips. A blade has a much stiffer base.
const habits = {
  crown: { rx: 13, ry: 9, reach: 1.55, rate: 1.55, stiffness: 0.32 },
  bush: { rx: 8, ry: 7, reach: 1.8, rate: 2.45, stiffness: 0.65 },
  grass: { rx: 4, ry: 6, reach: 3.1, rate: 4.9, stiffness: 1.5 },
  fern: { rx: 7, ry: 10, reach: 3.2, rate: 2.05, stiffness: 1.15 },
  flower: { rx: 5, ry: 6, reach: 1.6, rate: 2.9, stiffness: 0.55 },
};

type Sprig = {
  plant: Plant;
  x: number;
  y: number;
  phase: number;
  fine: boolean;
  pixels: Uint32Array;
};
const gardens = new WeakMap<Art, Sprig[]>();

// White and violet petals sit outside the green leaf mask. Only consider
// them inside hand-picked flower beds, never across the whole painting.
function isPetal(pixel: number) {
  const r = pixel & 255,
    g = (pixel >>> 8) & 255,
    b = (pixel >>> 16) & 255;
  return (r > 215 && g > 185 && b > 122) || (b > 115 && r > g * 1.14 && b > g * 1.24);
}

// Split the actual artwork into small sprays once. The low part of each
// packed entry stores its distance from the root. The upper bits address
// the original pixel. Each pixel belongs to at most one moving sprig.
function grow(art: Art, scene: Landscape) {
  const result: Sprig[] = [];
  const taken = new Uint8Array(art.source.length);
  let state = 8549;
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const beds = groves[scene];
  for (const plant of ["flower", "fern", "grass", "bush", "crown"] as const) {
    const habit = habits[plant];
    for (const [cx, cy, w, h] of beds[plant] ?? []) {
      const count = Math.ceil((3.1 * w * h) / (habit.rx * habit.ry));
      for (let n = 0; n < count; n++) {
        const angle = rand() * 2 * Math.PI,
          dist = Math.sqrt(rand());
        const x = Math.round(2 * (cx + w * dist * Math.cos(angle)));
        const y = Math.round(2 * (cy + h * dist * Math.sin(angle)));
        const fine = plant === "crown" && rand() < 0.45;
        const rx = fine ? 5 : habit.rx,
          ry = fine ? 5 : habit.ry;
        if (x < rx + 4 || x + rx + 4 >= WIDTH || y < ry || y + ry >= HEIGHT) continue;
        const pixels: number[] = [];
        for (let dy = -ry; dy < ry; dy++) {
          const bend = Math.min(1, (ry - dy) / (1.38 * ry)) ** habit.stiffness;
          for (let dx = -rx; dx <= rx; dx++) {
            const i = (y + dy) * WIDTH + x + dx;
            if (taken[i]) continue;
            const petal = plant === "flower" && art.layer[i] === 0 && isPetal(art.source[i]);
            if (art.layer[i] !== LEAVES && !petal) continue;
            const edge = 1 - (dx / rx) ** 2 - (dy / ry) ** 2;
            if (edge <= 0) continue;
            const strength = Math.round((petal ? 220 : art.weight[i]) * bend * Math.min(1, edge * 2.5));
            if (strength > 18) pixels.push((i << 8) | strength);
          }
        }
        if (pixels.length < 6) continue;
        for (const p of pixels) taken[p >>> 8] = 1;
        result.push({
          x,
          y,
          plant,
          phase: rand() * Math.PI * 2,
          fine,
          pixels: new Uint32Array(pixels),
        });
      }
    }
  }
  gardens.set(art, result);
  return result;
}

// Wind travels across world coordinates. Two different intervals separate
// the squalls, leaving long rests. Neighbours share the breeze, not a pose.
export function breeze(x: number, y: number, t: number) {
  const arrival = t - x / 162 - y / 485;
  const wave = Math.max(0, Math.sin(arrival * 0.94 + 0.65 * Math.sin(arrival * 0.49)));
  const second = Math.max(0, Math.sin(arrival * 1.46 + 2.1));
  return wave * wave * 0.78 + second * second * 0.29;
}

export function wind(art: Art, out: Uint32Array, box: Screen, scene: Landscape, t: number, step: number) {
  const { source, layer, behind } = art;
  const sprigs = gardens.get(art) ?? grow(art, scene);
  const right = box.x + box.width,
    bottom = box.y + box.height;
  for (const s of sprigs) {
    if (!visible(box, s.x, s.y, 14)) continue;
    const { rate, reach } = habits[s.plant];
    const phase = t * rate * (1 + 0.11 * Math.sin(s.phase)) + s.phase;
    const gust = breeze(s.x, s.y, t);
    const flutter = Math.sin(phase * (s.fine ? 3.3 : 1.7) + s.phase);
    const rest = Math.max(0, Math.cos(t * 0.91 + s.phase * 2));
    const sway = reach * (gust * (0.72 + 0.22 * Math.sin(phase) + 0.14 * flutter) + rest * 0.24 * flutter);
    if (Math.abs(sway) < 0.09) continue;
    // Move a selected spray around its pinned base. Sample horizontally
    // inside the cutout only. No vertical camera-like movement or zoom.
    const sign = sway > 0 ? -1 : 1;
    for (const p of s.pixels) {
      const i = p >>> 8,
        x = i % WIDTH,
        y = (i / WIDTH) | 0;
      if (x < box.x || x >= right || y < box.y || y >= bottom) continue;
      if (step === 2 && ((x - box.x) | (y - box.y)) & 1) continue;
      const amount = Math.abs(sway) * (p & 255);
      const j = i + sign * (amount >>> 8),
        k = j + sign;
      const under = behind?.[i] ?? source[i];
      const a = layer[j] === LEAVES || (s.plant === "flower" && isPetal(source[j])) ? source[j] : under;
      const b = layer[k] === LEAVES || (s.plant === "flower" && isPetal(source[k])) ? source[k] : under;
      out[((y - box.y) / step) * (box.width / step) + (x - box.x) / step] = mix(a, b, amount & 255);
    }
  }
}

// A few separate leaves peel away from the painted crowns. Give each a
// long rest before it can shed another one, and turn it edge-on in flight.
export function fallingLeaves(ctx: Brush, scene: Landscape, box: Screen, t: number) {
  const trees = groves[scene].crown ?? [];
  ctx.save();
  for (let i = 0; i < trees.length; i++) {
    const [x, y] = trees[i];
    const age = (t / (9 + (i % 6)) + i * 0.618) % 1;
    if (age > 0.32 || !visible(box, x * 2, y * 2, 134)) continue;
    const u = age / 0.32;
    const turn = Math.sin(16 * u + i);
    const px = Math.round(x * 2 + 78 * u + 15 * turn);
    const py = Math.round(y * 2 + 107 * u + 5 * Math.cos(16 * u + i));
    const span = 1 + Math.round(Math.abs(turn) * 2);
    ctx.globalAlpha = 0.84 * Math.sin(u * Math.PI);
    ctx.fillStyle = scene === "watch" ? "#c15b26" : "#74902e";
    ctx.fillRect(px, py, span + 2, 2);
    ctx.fillStyle = scene === "watch" ? "#ffd268" : "#dded7a";
    ctx.fillRect(px + 1, py - 1, span, 1);
    ctx.fillRect(px + (turn > 0 ? span + 1 : 0), py - 2, 1, 1);
  }
  ctx.restore();
}

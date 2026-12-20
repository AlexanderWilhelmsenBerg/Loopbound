import { groves, type Plant } from "./maps/groves";
import { WIDTH, HEIGHT, LEAVES, type Landscape } from "./scenery";
import { mix, visible, type Art, type Brush, type Screen } from "./pixels";

// Radii in map pixels. The large shapes are sprays of foliage. Each one
// carries small, independently timed tips. A blade has a much stiffer base.
const habits = {
  crown: { rx: 16, ry: 12, reach: 5, rate: 1.92, stiffness: 0.32 },
  bush: { rx: 10, ry: 9, reach: 4.1, rate: 2.45, stiffness: 0.65 },
  grass: { rx: 5, ry: 7, reach: 4.6, rate: 4.9, stiffness: 1.5 },
  fern: { rx: 9, ry: 12, reach: 6.2, rate: 2.05, stiffness: 1.15 },
  flower: { rx: 7, ry: 8, reach: 3.5, rate: 2.9, stiffness: 0.55 },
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
        const rx = fine ? 7 : habit.rx,
          ry = fine ? 7 : habit.ry;
        if (x < rx + 10 || x + rx + 10 >= WIDTH || y < ry + 6 || y + ry + 6 >= HEIGHT) continue;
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
            const strength = Math.round(
              (petal ? 220 : Math.min(255, art.weight[i] * 1.9)) * bend * Math.min(1, edge * 3),
            );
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
    if (!visible(box, s.x, s.y, 22)) continue;
    const { rate, reach } = habits[s.plant];
    const phase = t * rate * (1 + 0.13 * Math.cos(s.phase)) + s.phase;
    const gust = breeze(s.x, s.y, t);
    const flutter = Math.sin(phase * (s.fine ? 2.2 : 1.4) + s.phase);
    // Even in the lull, selected tips pass through distinct poses. The
    // base holds, then the crown dips and rebounds after the gust.
    const sway = reach * (0.64 * gust + (0.47 + 0.22 * gust) * Math.sin(phase) + 0.17 * flutter);
    const dip = s.plant === "crown" || s.plant === "fern" ? 1.8 * Math.cos(phase) + 0.65 * flutter : 0;
    for (const p of s.pixels) {
      const i = p >>> 8,
        x = i % WIDTH,
        y = (i / WIDTH) | 0;
      if (x < box.x || x >= right || y < box.y || y >= bottom) continue;
      if (step === 2 && ((x - box.x) | (y - box.y)) & 1) continue;
      const bend = (p & 255) / 255;
      const dx = Math.round((sway * bend) / 2) * 2,
        dy = Math.round((dip * bend) / 2) * 2;
      if (!dx && !dy) continue;
      const j = i - dx - dy * WIDTH;
      const colour =
        layer[j] === LEAVES || (s.plant === "flower" && isPetal(source[j]))
          ? source[j]
          : (behind?.[i] ?? source[i]);
      out[((y - box.y) / step) * (box.width / step) + (x - box.x) / step] = colour;
    }
    // Distinct two-tone blades and leaf tips carry the silhouette across
    // the pixel grid. Pick colours from this plant, including autumn red.
    if (s.plant === "flower" || s.phase > 3.4) continue;
    const anchor = s.pixels[s.pixels.length >> 1] >>> 8;
    const x0 = anchor % WIDTH,
      y0 = (anchor / WIDTH) | 0;
    if (layer[anchor] !== LEAVES) continue;
    const colour = source[anchor],
      green = (colour >> 8) & 255;
    const warm = (colour & 255) > green + 16;
    const light = mix(
      colour,
      warm ? 0xff6ccfff : green > 123 ? 0xff8bf1ed : 0xff8ac682,
      green > 150 ? 102 : 79,
    );
    const shade = mix(colour, 0xff372120, 105);
    const grass = s.plant === "grass",
      fern = s.plant === "fern";
    const tall = grass ? 5 : fern ? 7 : 4;
    const flip = Math.sin(s.phase * 13) > 0 ? 1 : -1;
    const tilt = sway * (grass ? 1.35 : 1);
    const stride = box.width / step;
    for (let row = 0; row < tall; row++) {
      const u = row / (tall - 1);
      const y = (y0 + 4 - row * 2) & ~1;
      const center = (x0 + Math.round(tilt * u * u + flip * (fern ? 5 : 3) * u)) & ~1;
      const span = grass ? 0 : fern ? (row % 2 ? 2 : 0) : row === 1 || row === 2 ? 1 : 0;
      for (let leaf = grass ? -1 : -span; leaf <= (grass ? 1 : span); leaf++) {
        if (grass && leaf !== 0 && row >= tall - 1) continue;
        const x = center + leaf * (grass ? 2 * Math.round(1 + u * 1.7) : 2);
        if (layer[y * WIDTH + x] !== LEAVES || x < box.x || x + 1 >= right || y < box.y || y + 1 >= bottom)
          continue;
        const idx = Math.floor((y - box.y) / step) * stride + Math.floor((x - box.x) / step);
        const ink = row === 0 || (leaf === -1 && row < 3) ? shade : light;
        out[idx] = ink;
        if (step === 1) out[idx + 1] = out[idx + stride] = out[idx + stride + 1] = ink;
      }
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
    const age = (t / (6 + (i % 5)) + i * 0.618) % 1;
    if (age > 0.53 || !visible(box, x * 2, y * 2, 163)) continue;
    const u = age / 0.53;
    const turn = Math.sin(16 * u + i);
    const px = Math.round(x * 2 + 95 * u + 20 * turn);
    const py = Math.round(y * 2 + 142 * u + 5 * Math.cos(16 * u + i));
    const span = 2 + Math.round(Math.abs(turn) * 4);
    ctx.globalAlpha = Math.min(1, 2.2 * Math.sin(u * Math.PI));
    ctx.fillStyle = scene === "watch" ? "#c15b26" : "#74902e";
    ctx.fillRect(px, py, span + 3, 4);
    ctx.fillStyle = scene === "watch" ? "#ffd268" : "#dded7a";
    ctx.fillRect(px + 1, py - 1, span + 1, 3);
    ctx.fillRect(px + (turn > 0 ? span + 1 : 0), py - 3, 2, 2);
  }
  ctx.restore();
}

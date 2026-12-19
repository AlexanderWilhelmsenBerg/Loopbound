import { braziers, campfire } from "./maps/landmarks";
import { surface, WIDTH, type Landscape } from "./scenery";
import { mix, visible, type Art, type Brush, type Screen } from "./pixels";

const fires = {
  hollow: [{ ...campfire, width: 23, height: 37 }],
  watch: braziers.map((p) => ({ ...p, width: 32, height: 39 })),
  ruins: [{ x: 773, y: 192, width: 33, height: 43 }],
  spring: [],
  gate: [],
};
export const hearths = (scene: Landscape) => fires[scene];

// A 12-cel loop, in sprite pixels measured upwards from the fuel.
// Each pose defines the tip, the crook of the central tongue, the two
// side tongues and a little piece of flame that separates and burns out.
const poses = [
  // x, height, crook, left, right, cinder x / height
  [-1, 18, 2, 9, 6, 4, 13],
  [-3, 20, 1, 7, 9, 5, 15],
  [-2, 17, -1, 5, 10, 4, 18],
  [1, 15, -2, 7, 12, -3, 20],
  [3, 16, -1, 9, 8, -4, 22],
  [2, 19, 1, 12, 6, 5, 12],
  [0, 21, 2, 10, 5, 6, 14],
  [-2, 18, 0, 7, 8, 5, 17],
  [0, 16, -2, 6, 10, -1, 20],
  [2, 14, -1, 8, 12, -2, 22],
  [1, 15, 1, 11, 9, 5, 14],
  [-1, 17, 2, 12, 7, 6, 16],
];
const atlases = new Map<boolean, ReturnType<typeof surface>>();
function atlas(blue: boolean) {
  const ready = atlases.get(blue);
  if (ready) return ready.canvas;
  const c = surface(24 * poses.length, 24);
  const palette = blue
    ? ["#1085ebaa", "#12cffa", "#65fcff", "#f1ffff"]
    : ["#f04e12c9", "#ff8b12", "#ffdb32", "#fff7b2"];
  poses.forEach(([tip, h, bend, left, right, ex, ey], index) => {
    const x0 = 24 * index + 12;
    // Build crisp scanlines from the four nested flame silhouettes.
    for (let ink = 0; ink < 4; ink++) {
      c.fillStyle = palette[ink];
      const tongue = (base: number, peak: number, curve: number, height: number, width: number) => {
        const rows = Math.round(height * [1, 0.86, 0.66, 0.43][ink]);
        for (let y = 0; y < rows; y++) {
          const u = y / rows;
          const x = base + (peak - base) * u * u + curve * Math.sin(u * 5.1) * u;
          const radius = Math.max(
            0,
            Math.round((width - ink * 0.86) * (1 - u ** 1.2) * (1 - 0.23 * Math.sin(8 * u + index * 0.7))),
          );
          const foot = base === 0 ? 0 : 2;
          c.fillRect(x0 + Math.round(x) - radius, 22 - y - foot, 2 * radius + 1, 1);
        }
      };
      tongue(0, tip, bend, h, 4);
      if (ink < 3) {
        tongue(-4, -5 + Math.round(bend / 2), -1.6, left, 2.4);
        tongue(4, 5 + Math.round(bend / 2), 1.5, right, 2.3);
      }
    }
    c.fillStyle = palette[ey > 17 ? 0 : 1];
    c.fillRect(x0 + ex, 22 - ey, 1, ey > 17 ? 1 : 2);
  });
  atlases.set(blue, c);
  return c.canvas;
}

// Cover only the baked flame with the unlit painting. The hearth stones,
// logs and iron rim retain their original outlines through every pose.
export function uncover(art: Art, out: Uint32Array, box: Screen, scene: Landscape) {
  if (!art.behind) return;
  for (const { x, y, width, height } of hearths(scene)) {
    // The altar has small blue wisps well above the core.
    const reach = scene === "ruins" ? 83 : height + 14;
    if (!visible(box, x, y, reach)) continue;
    for (let dy = 0; dy < reach; dy++) {
      const row = y - dy;
      if (row < box.y || row >= box.y + box.height) continue;
      const radius = width * 0.55 + 5 - dy * 0.115;
      for (let dx = -Math.ceil(radius); dx <= radius; dx++) {
        const col = x + dx;
        if (col < box.x || col >= box.x + box.width) continue;
        const i = row * WIDTH + col;
        const amount = Math.min(1, (radius - Math.abs(dx)) / 5, (reach - dy) / 12, (dy + 1) / 4);
        if (amount > 0)
          out[(row - box.y) * box.width + col - box.x] = mix(
            art.source[i],
            art.behind[i],
            Math.round(amount * 256),
          );
      }
    }
  }
}

export function flames(ctx: Brush, scene: Landscape, box: Screen, seconds: number, hasBacking: boolean) {
  const blue = scene === "ruins";
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  for (const [id, { x, y, width, height }] of hearths(scene).entries()) {
    if (!visible(box, x, y, 106)) continue;
    const t = seconds + id * 0.41;
    const cel = Math.floor(t * 12) % poses.length;
    const w = Math.round((width * 24) / 14),
      h = Math.round((height * 24) / 20);
    // With missing scenery retain the painted flame, its light and sparks.
    if (hasBacking) ctx.drawImage(atlas(blue), cel * 24, 0, 24, 24, x - Math.round(w / 2), y - h + 2, w, h);
    // Soft, broken smoke curls drift out separately from the sparks.
    if (!blue)
      for (let i = 0; i < 5; i++) {
        const age = (t * 0.32 + i * 0.2) % 1;
        const ox = Math.round(x + Math.sin(age * 8 + i) * 4 + age * age * 14);
        const oy = Math.round(y - 23 - age * 64);
        const puff = 2 + Math.round(5 * age);
        ctx.fillStyle = "#bfa995";
        ctx.globalAlpha = 0.12 * Math.sin(Math.PI * age);
        ctx.fillRect(ox - puff, oy, puff * 2, puff);
        ctx.fillRect(ox - puff + 2, oy - 2, puff * 2 - 4, puff + 4);
      }
    for (let i = 0; i < 10; i++) {
      const life = (t * (0.52 + 0.036 * i) + i * 0.311) % 1;
      const rise = (26 + i * 4) * life * (1.4 - 0.4 * life);
      ctx.globalAlpha = (1 - life * life) * 0.94;
      ctx.fillStyle = blue ? "#9effff" : life < 0.45 ? "#fffd9d" : "#ff962b";
      ctx.fillRect(
        Math.round(x + Math.sin(i * 14) * 9 + Math.sin(i + rise * 0.19) * 3 + life * life * 7),
        Math.round(y - 8 - rise),
        i % 3 ? 1 : 2,
        life < 0.58 ? 2 : 1,
      );
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

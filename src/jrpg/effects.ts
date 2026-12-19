import { braziers, campfire, courtFalls, springFall } from "./maps/landmarks";
import type { Point } from "./content";
import { surface, scenery, WIDTH, HEIGHT, LEAVES, POOL, FALL, type Landscape } from "./scenery";

export type Screen = Point & { width: number; height: number };
type Art = ReturnType<typeof scenery>;
const { sin, cos, floor } = Math;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

// Interpolate in source pixels, before the game scales the field. This keeps
// even a fraction of a pixel of wind visible without blurring the whole map.
function mix(a: number, b: number, f: number) {
  const u = 256 - f;
  return (
    0xff000000 |
    ((((a & 0xff00ff) * u + (b & 0xff00ff) * f) >>> 8) & 0xff00ff) |
    ((((a & 0xff00) * u + (b & 0xff00) * f) >>> 8) & 0xff00)
  );
}
function sample(src: Uint32Array, x: number, y: number) {
  x = Math.max(0, Math.min(WIDTH - 2, x));
  y = Math.max(0, Math.min(HEIGHT - 2, y));
  const i = floor(y) * WIDTH + floor(x),
    fx = ((x - floor(x)) * 256) | 0,
    fy = ((y - floor(y)) * 256) | 0;
  return mix(mix(src[i], src[i + 1], fx), mix(src[i + WIDTH], src[i + WIDTH + 1], fx), fy);
}

// Sample the moving cutout over its stationary backing. Resolve the four
// pixels independently so a fractional step reveals a fractional edge.
// The empty part always shows the destination's own background, even if
// the displaced sample falls several pixels away behind a solid object.
export function displaced(art: Art, i: number, x: number, y: number, reveal = 256) {
  const { layer, source, behind } = art;
  const kind = layer[i];
  if (!behind && kind === LEAVES) return sample(source, x, y);
  x = Math.max(0, Math.min(WIDTH - 1, x));
  y = Math.max(0, Math.min(HEIGHT - 1, y));
  const left = floor(x),
    top = floor(y),
    a = top * WIDTH + left;
  const b = left < WIDTH - 1 ? a + 1 : a;
  const next = top < HEIGHT - 1 ? WIDTH : 0;
  const c = a + next,
    d = b + next;
  const fx = ((x - left) * 256) | 0,
    fy = ((y - top) * 256) | 0;
  // The lip of a waterfall touches flowing water. It must not open a
  // seam to the riverbed simply because the two currents run at different speeds.
  const wet = behind && kind >= POOL;
  const sa = wet ? layer[a] >= POOL : layer[a] === kind;
  const sb = wet ? layer[b] >= POOL : layer[b] === kind;
  const sc = wet ? layer[c] >= POOL : layer[c] === kind;
  const sd = wet ? layer[d] >= POOL : layer[d] === kind;
  if (sa && sb && sc && sd) {
    return mix(mix(source[a], source[b], fx), mix(source[c], source[d], fx), fy);
  }
  if (!behind) return source[i];
  const base = mix(source[i], behind[i], reveal);
  return mix(
    mix(sa ? source[a] : base, sb ? source[b] : base, fx),
    mix(sc ? source[c] : base, sd ? source[d] : base, fx),
    fy,
  );
}

// A tongue may stretch into the meadow, but it should never pull green
// pixels out of the meadow as it sinks back into the fire.
function flame(color: number) {
  const r = color & 255,
    g = (color >>> 8) & 255,
    b = (color >>> 16) & 255;
  return clamp((r - 199) / 46) * clamp((r - g + 6) / 40 + (r - 135 - b) / 110);
}

// Keep the hearth, charred wood and rim intact. The painted hot core feeds
// faster rising, curling tips. Eddies travel upwards and loosen at the top.
function hearth(
  out: Uint32Array,
  src: Uint32Array,
  box: Screen,
  cx: number,
  cy: number,
  t: number,
  torch = false,
  behind?: Uint32Array,
) {
  if (cx + 68 < box.x || cx - 68 > box.x + box.width || cy + 64 < box.y || cy - 72 > box.y + box.height)
    return;
  const pulse = sin(7.1 * t) + 0.55 * sin(12.7 * t + 0.9) + 0.31 * sin(19.2 * t);
  const radius = torch ? 18 : 12;
  const light = 0.09 + 0.042 * pulse;
  for (let y = Math.max(box.y, cy - 70); y < Math.min(box.y + box.height, cy + 58); y++) {
    const h = cy - y;
    const curl = sin(0.24 * h - t * 9.6 + sin(t * 4.1)) * 0.85 + sin(0.12 * h - t * 5.3) * 1.4;
    for (let x = Math.max(box.x, cx - 64); x < Math.min(box.x + box.width, cx + 64); x++) {
      const dx = x - cx;
      const falloff = 1 - (dx * dx + (h - 8) ** 2) / 3600;
      if (falloff <= 0) continue;
      const idx = (y - box.y) * box.width + x - box.x;
      let color = out[idx];
      if (h > 0 && h < 52 && Math.abs(dx) < radius + 4) {
        const tip = clamp(h / 29);
        const strength = clamp(h / 5) * clamp((52 - h) / 14) * clamp((radius + 4 - Math.abs(dx)) / 5);
        const plume = sin(0.46 * dx + 0.26 * h - t * 11 + curl * 0.5);
        const lift = (0.17 * pulse + 0.16 * plume + 0.1 * sin(dx * 0.78 + t * 6.7)) * h;
        const lean = tip * (curl * 1.65 + plume + 2 * sin(t * 2.2));
        const hot = sample(src, x + lean * strength, y + lift * strength);
        const original = flame(color);
        const under = behind?.[y * WIDTH + x] ?? sample(src, cx + (dx < 0 ? -1 : 1) * (radius + 2), y);
        const base = mix(color, under, Math.floor(220 * original * tip));
        color = mix(base, hot, Math.floor(256 * Math.max(flame(hot), 1 - tip)));
      }
      const heat = light * falloff * falloff;
      out[idx] = mix(color, 0xff318bff, Math.floor(heat * 180));
    }
  }
}

function sparks(
  c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
) {
  for (let i = 0; i < 8; i++) {
    const life = (t * (0.61 + 0.051 * i) + i * 0.311) % 1;
    const a = life * life;
    const height = (23 + 5 * i) * (life * (1.3 - 0.3 * life));
    const px = x + sin(14 * i) * 6 + sin(height * 0.19 + i) * life * 3 + 7 * a;
    const py = y - 6 - height;
    c.globalAlpha = 1 - a;
    c.fillStyle = life < 0.38 ? "#fff99c" : "#ffad36";
    c.fillRect(Math.round(px), Math.round(py), i % 4 === 0 && life < 0.45 ? 2 : 1, life < 0.54 ? 2 : 1);
  }
  c.globalAlpha = 1;
}

// The foot of each cascade throws up spray. Ripples widen and fade as they
// cross the pool. Clip each glint to water so the shallows stay behind rocks.
function splash(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  art: Art,
  x: number,
  y: number,
  radius: number,
  t: number,
) {
  ctx.fillStyle = "#edffff";
  for (let ring = 0; ring < 3; ring++) {
    const life = (t * 0.54 + ring / 3) % 1;
    const r = radius * (0.2 + 0.8 * life);
    ctx.globalAlpha = (1 - life) * 0.6;
    for (let i = 0; i < 96; i++) {
      const angle = (i * Math.PI) / 96;
      if (sin(angle * 13 + t * 3.1 + ring) < -0.24) continue;
      const px = Math.round(x + cos(angle) * r),
        py = Math.round(y + sin(angle) * r * 0.28);
      if (art.layer[py * WIDTH + px] === POOL) ctx.fillRect(px, py, radius > 80 ? 5 : 2, radius > 80 ? 2 : 1);
    }
  }
  for (let i = 0; i < 13; i++) {
    const life = (t * (1.7 + (i % 4) * 0.19) + i * 0.618) % 1;
    const dx = sin(i * 9.3) * radius * 0.27;
    const dy = life * (1 - life) * (21 + i * 1.5);
    ctx.globalAlpha = (1 - life) * 0.85;
    ctx.fillRect(Math.round(x + dx * (0.6 + life)), Math.round(y - dy), 2, 2);
  }
  ctx.globalAlpha = 1;
}

// The gust is a travelling wave plus shorter, faster ripples on the leaves.
// Evaluate the trigonometry per column and per row, not per source pixel.
function render(art: Art, out: Uint32Array, box: Screen, scene: Landscape, t: number, step: number) {
  const { layer, source, weight } = art;
  const right = box.x + box.width,
    bottom = box.y + box.height;
  const columns = new Float32Array(box.width * 6);
  for (let x = box.x, k = 0; x < right; x++, k += 6) {
    const phase = x * 0.028 - t * 2.48 + 0.36 * sin(t * 1.3);
    columns[k] = sin(phase);
    columns[k + 1] = cos(phase);
    columns[k + 2] = sin(x * 0.112 - t * 4.2);
    columns[k + 3] = sin(x * 0.058 + t * 2.3);
    columns[k + 4] = cos(x * 0.13 - t * 1.44);
    columns[k + 5] = sin(x * 0.38 + 2.1 * sin(x * 0.24));
  }
  let dest = 0;
  const close = scene === "spring";
  for (let y = box.y; y < bottom; y += step) {
    const a = sin(y * 0.016),
      b = cos(y * 0.016),
      flutter = sin(y * 0.149 + t * 1.37);
    const wave = sin(y * (close ? 0.23 : 0.39) - t * 3.6);
    const swell = cos(y * 0.13 - t * 2.2);
    const crest = sin(y * 0.32 - t * 6.2);
    for (let x = box.x, i = y * WIDTH + x, k = 0; x < right; x += step, i += step, dest++, k += 6 * step) {
      const kind = layer[i],
        w = weight[i] / 255;
      if (!kind || !w) {
        out[dest] = source[i];
        continue;
      }
      if (kind === LEAVES) {
        const wind = columns[k] * b + columns[k + 1] * a;
        const twist = columns[k + 2] * flutter;
        out[dest] = displaced(
          art,
          i,
          x + w * (2.25 * wind + 0.82 * twist),
          y + w * (0.62 * columns[k + 1] + 0.39 * twist),
        );
      } else if (kind === POOL) {
        const ripple = wave * columns[k + 3] + 0.53 * crest * columns[k + 4];
        const dx = (1.3 * swell + 0.85 * ripple) * w;
        const dy = (close ? 2.25 : 1.2) * (ripple + 0.38 * swell) * w;
        const color = displaced(art, i, x + dx, y + dy);
        // Small moving highlights catch on the crests, including the painted
        // reflection of the sun in the spring cut-in.
        out[dest] = ripple > 1.02 ? mix(color, 0xffe4fff3, Math.floor((ripple - 1.02) * 132 * w)) : color;
      } else {
        const vertical = kind === FALL;
        // Two offset streams of the original foam crossfade. Each moves
        // downstream continuously instead of reversing at the end of a cycle.
        const phase = t * (vertical ? 2.6 : 1.25) + columns[k + 5] * 0.13;
        const f = phase - floor(phase),
          g = f < 0.5 ? f + 0.5 : f - 0.5;
        const speed = (vertical ? 22 : 14) * w;
        const dx = (vertical ? 0.46 : 1.18) * (crest + columns[k + 3]) * w;
        const shift = vertical ? 0 : columns[k + 4] * 0.23;
        const p = (f - 0.5) * speed,
          q = (g - 0.5) * speed;
        // Pale spray hangs over the darker bed even between moving crests.
        // Let the bed show through progressively as the water clears.
        const mist = clamp(((source[i] & 255) - 60) / 110);
        const reveal = floor(256 * (1 - 0.86 * mist) * w);
        const first = displaced(art, i, x + dx + shift * p, y - p, reveal);
        const second = displaced(art, i, x + dx + shift * q, y - q, reveal);
        out[dest] = mix(first, second, Math.floor(Math.abs(f - 0.5) * 512));
      }
    }
  }
  if (scene === "hollow") hearth(out, source, box, campfire.x, campfire.y, t, false, art.behind);
  if (scene === "watch")
    braziers.forEach(({ x, y }, i) => hearth(out, source, box, x, y, t + i * 0.65, true, art.behind));
}

// Keep the previous map ready for the return from a cut-in. Bound the
// decoded source and masks to two landscapes, even after visiting every area.
const plates = new Map<Landscape, Art>();
export const prepared = (scene: Landscape) => plates.has(scene);
function plate(scene: Landscape, image?: CanvasImageSource, backing?: CanvasImageSource) {
  let art = plates.get(scene);
  if (art) plates.delete(scene);
  else {
    if (!image) throw new Error("Missing scenery source");
    if (plates.size === 2) plates.delete(plates.keys().next().value!);
    art = scenery(image, scene, backing);
  }
  plates.set(scene, art);
  return art;
}

export type Request = { scene: Landscape; box: Screen; time: number };
export type Frame = { scene: Landscape; box: Screen; bitmap: ImageBitmap };

function target(width: number, height: number) {
  const ctx = surface(width, height);
  const pixels = ctx.createImageData(width, height);
  return { ctx, pixels, out: new Uint32Array(pixels.data.buffer) };
}
let output: ReturnType<typeof target> | undefined;
export function paint(
  { scene, box, time: t }: Request,
  image?: CanvasImageSource,
  backing?: CanvasImageSource,
) {
  const art = plate(scene, image, backing);
  // Cut-ins are framed at 384 × 216. Sample them at twice that resolution.
  const step = scene === "spring" || scene === "gate" ? 2 : 1;
  const { width, height } = box;
  if (!output || output.pixels.width !== width / step || output.pixels.height !== height / step)
    output = target(width / step, height / step);
  const { ctx, pixels, out } = output;
  render(art, out, box, scene, t, step);
  ctx.putImageData(pixels, 0, 0);
  ctx.save();
  ctx.scale(1 / step, 1 / step);
  ctx.translate(-box.x, -box.y);
  if (scene === "hollow") {
    const { x, y, spray } = springFall;
    if (box.x + width > x - spray && box.y < y + spray) splash(ctx, art, x, y, spray, t);
    sparks(ctx, campfire.x, campfire.y, t);
  }
  if (scene === "ruins") {
    for (const { x, y, spray } of courtFalls)
      if (spray && box.x + width > x - spray && box.y < y + spray)
        splash(ctx, art, x, y, spray, t + y * 0.013);
  }
  if (scene === "spring") splash(ctx, art, 1174, 539, 138, t);
  if (scene === "watch") braziers.forEach(({ x, y }, i) => sparks(ctx, x, y, t + i * 0.65));
  ctx.restore();
  return ctx.canvas;
}

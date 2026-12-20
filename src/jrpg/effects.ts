import { paintCells } from "./palette";
import { cascades, currentSlopes } from "./maps/landmarks";
import { surface, scenery, WIDTH, HEIGHT, LEAVES, POOL, FALL, CURRENT, type Landscape } from "./scenery";
import { mix, visible, type Screen, type Art } from "./pixels";
import { fallingLeaves, wind } from "./wind";
import { flames, uncover } from "./fire";
export type { Screen } from "./pixels";
const { sin, cos, floor } = Math;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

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
    const r = radius * (0.16 + 1.04 * life);
    ctx.globalAlpha = (1 - life) * 0.94;
    for (let i = 0; i < 96; i++) {
      const angle = (i * Math.PI) / 96;
      if (sin(angle * 13 + t * 3.1 + ring) < -0.24) continue;
      const px = Math.round(x + cos(angle) * r),
        py = Math.round(y + sin(angle) * r * 0.28);
      if (art.layer[py * WIDTH + px] >= POOL) ctx.fillRect(px, py, radius > 80 ? 10 : 5, radius > 80 ? 4 : 2);
    }
  }
  for (let i = 0; i < 13; i++) {
    const life = (t * (1.7 + (i % 4) * 0.19) + i * 0.618) % 1;
    const dx = sin(i * 9.3) * radius * 0.27;
    const dy = life * (1 - life) * (21 + i * 1.5);
    ctx.globalAlpha = (1 - life) * 0.85;
    ctx.fillRect(Math.round(x + dx * (0.6 + life)), Math.round(y - dy), 3, 3);
  }
  ctx.globalAlpha = 1;
}

function slope(scene: Landscape, y: number) {
  if (scene !== "ruins" && scene !== "watch") return 0;
  const bends = currentSlopes[scene];
  for (let i = 1; i < bends.length; i++) {
    const [end, b] = bends[i];
    if (y > end) continue;
    const [start, a] = bends[i - 1];
    return a + (b - a) * clamp((y - start) / (end - start));
  }
  return 0;
}

// Low arcs following the sandy lip of the spring. Fade each broken line
// before it reaches land, so the rocks and the bank keep their silhouette.
function shallows(ctx: ReturnType<typeof surface>, art: Art, t: number) {
  ctx.fillStyle = "#fff6cc";
  for (let i = 0; i < 3; i++) {
    const age = (t * 0.31 + i / 3) % 1;
    ctx.globalAlpha = 0.76 * Math.sin(age * Math.PI);
    for (let x = 1286; x < 1466; x += 2) {
      const y = Math.round(393 + age * 31 - (x - 1370) ** 2 * 0.0032 + 2 * sin(x * 0.12 - t));
      if (art.layer[y * WIDTH + x] === POOL && sin(x * 0.19 + i + t * 1.65) > 0.05) ctx.fillRect(x, y, 3, 2);
    }
  }
  ctx.globalAlpha = 1;
}

// Keep the bed fixed. Short, broken glints skim the surface, then
// disappear. River streaks follow the channel instead of crossing land.
function waterDetails(
  ctx: ReturnType<typeof surface>,
  art: Art,
  box: Screen,
  scene: Landscape,
  t: number,
  step: number,
) {
  ctx.fillStyle = "#e3ffff";
  const left = Math.floor(box.x / 32) * 32 - 96,
    top = Math.floor(box.y / 19) * 19 - 95;
  for (let y = top; y < box.y + box.height + 19; y += 19) {
    for (let x = left; x < box.x + box.width + 32; x += 32) {
      const seed = (Math.imul(x + 2347, 733) ^ Math.imul(y + 173, 967)) >>> 0;
      const sx = x + (seed % 31),
        sy = y + ((seed >>> 7) % 19);
      if (sx < 0 || sx >= WIDTH || sy < 0 || sy >= HEIGHT) continue;
      const kind = art.layer[sy * WIDTH + sx];
      if (kind < POOL) continue;
      const calm = kind === POOL;
      const life = (t * (calm ? 0.46 : kind === CURRENT ? 1.13 : 1.93) + (seed % 193) * 0.013) % 1;
      const drift = kind === CURRENT ? slope(scene, sy) : 0;
      const dx = calm ? 18 : drift * 37 + Math.sin(sy * 0.032) * 5;
      const dy = calm ? 5 : kind === CURRENT ? 37 : 66;
      const length = Math.round((7 + (seed % 15)) * Math.sin(Math.PI * life));
      ctx.globalAlpha = (calm ? 0.87 : 0.68) * Math.sin(Math.PI * life);
      for (let j = 0; j < length; j++) {
        const px = Math.round(sx + life * dx + (calm ? j : drift * j + Math.sin(j * 0.45) * 1.4));
        const py = Math.round(sy + life * dy + (calm ? 0 : j));
        if (px >= 0 && px < WIDTH && py < HEIGHT && art.layer[py * WIDTH + px] === kind)
          ctx.fillRect(px, py, step * 2, step * 2);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function render(art: Art, out: Uint32Array, box: Screen, scene: Landscape, t: number, step: number) {
  const { layer, source, weight } = art;
  const right = box.x + box.width,
    bottom = box.y + box.height;
  // Most of the image is still. Copy it directly and compute only the
  // water pass here. Individual plants are stamped on top afterwards.
  const columns = new Float32Array(box.width * 3);
  for (let x = box.x, k = 0; x < right; x++, k += 3) {
    columns[k] = sin(x * 0.058 + t * 2.3);
    columns[k + 1] = cos(x * 0.13 - t * 1.44);
    columns[k + 2] = sin(x * 0.38 + 2.1 * sin(x * 0.24));
  }
  let dest = 0;
  const close = scene === "spring";
  for (let y = box.y; y < bottom; y += step) {
    const flow = slope(scene, y);
    const wave = sin(y * (close ? 0.23 : 0.39) - t * 3.6);
    const swell = cos(y * 0.13 - t * 2.2);
    const crest = sin(y * 0.32 - t * 6.2);
    for (let x = box.x, i = y * WIDTH + x, k = 0; x < right; x += step, i += step, dest++, k += 3 * step) {
      const kind = layer[i];
      if (kind < POOL || !weight[i]) {
        out[dest] = source[i];
        continue;
      }
      const w = weight[i] / 255;
      if (kind === POOL) {
        const ripple = wave * columns[k] + 0.53 * crest * columns[k + 1];
        // Replace the baked reflection at the destination. Broad waves
        // transport colour sideways. Short moving crests and dark troughs
        // describe the surface independently of the painted highlights.
        const dx = (5.1 * swell + 3.2 * ripple) * w;
        const dy = (close ? 4.8 : 2.8) * (ripple + 0.45 * swell) * w;
        const reflected = displaced(art, i, x + dx, y + dy, 78);
        const band = (0.84 * wave + 0.52 * crest) * (0.72 + 0.28 * columns[k]) + columns[k + 1] * 0.21;
        out[dest] =
          band > 0.66
            ? mix(reflected, 0xffedfff0, Math.min(142, floor((band - 0.66) * 207 * w)))
            : band < -0.61
              ? mix(reflected, 0xff63451b, Math.min(91, floor((-0.61 - band) * 120 * w)))
              : reflected;
      } else {
        const vertical = kind === FALL;
        const phase = t * (vertical ? 2.55 : 1.52) + columns[k + 2] * 0.055;
        const f = phase - floor(phase),
          g = f < 0.5 ? f + 0.5 : f - 0.5;
        const speed = (vertical ? 43 : 28) * w;
        const dx = (vertical ? 0.9 : 1.57) * (crest + columns[k]) * w;
        const shift = vertical ? 0 : flow + columns[k + 1] * 0.12;
        const p = (f - 0.5) * speed,
          q = (g - 0.5) * speed;
        const mist = clamp(((source[i] & 255) - 60) / 110);
        const reveal = floor(256 * (1 - 0.86 * mist) * w);
        const first = displaced(art, i, x + dx - shift * p, y - p, reveal);
        const second = displaced(art, i, x + dx - shift * q, y - q, reveal);
        const foam = mix(first, second, floor(Math.abs(f - 0.5) * 512));
        const streak = sin(
          (y - t * (vertical ? 110 : 43)) * (vertical ? 0.12 : 0.18) +
            columns[k] * 1.6 +
            columns[k + 2] * 0.5,
        );
        out[dest] =
          streak > 0.57
            ? mix(foam, 0xfffcfff1, floor((streak - 0.57) * 236 * w))
            : streak < -0.48
              ? mix(foam, 0xff6c4721, floor((-streak - 0.48) * 150 * w))
              : foam;
      }
    }
  }
  wind(art, out, box, scene, t, step);
  uncover(art, out, box, scene);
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
export type Frame = { scene: Landscape; box: Screen; bitmap: ImageBitmap; still?: boolean };

// Reduced motion needs one whole map that can follow the camera. Reuse
// an existing plate when possible, without requesting a backing or masks.
export function stillMap(scene: Landscape, image?: CanvasImageSource) {
  const ctx = surface(WIDTH, HEIGHT);
  const art = plates.get(scene);
  if (art) {
    const pixels = ctx.createImageData(WIDTH, HEIGHT);
    new Uint32Array(pixels.data.buffer).set(art.source);
    ctx.putImageData(pixels, 0, 0);
  } else {
    if (!image) throw new Error("Missing scenery source");
    ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
    const pixels = ctx.getImageData(0, 0, WIDTH, HEIGHT);
    paintCells(new Uint32Array(pixels.data.buffer), WIDTH);
    ctx.putImageData(pixels, 0, 0);
  }
  return ctx.canvas;
}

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
  waterDetails(ctx, art, box, scene, t, step);
  if (scene === "hollow" && visible(box, 1370, 400, 100)) shallows(ctx, art, t);
  for (const { x, y, spray } of cascades[scene])
    if (visible(box, x, y, spray + 12)) splash(ctx, art, x, y, spray, t + y * 0.013);
  flames(ctx, scene, box, t, !!art.behind);
  fallingLeaves(ctx, scene, box, t);
  ctx.restore();
  return ctx.canvas;
}

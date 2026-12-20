import { WIDTH, HEIGHT, type Landscape } from "./scenery";
import { paint, stillMap, prepared, type Screen, type Frame } from "./effects";
import hollow from "./art/behind-hollow.webp";
import watch from "./art/behind-watch.webp";
import ruins from "./art/behind-ruins.webp";

const backgrounds = { hollow, watch, ruins };

const fps = 24;
// When motion is off, repaint only until the worker delivers the still.
// A scene switch or unmount cancels this listener as well as the timer.
const updates = new EventTarget();
export function watchScenery(paint: () => void, moving: boolean) {
  if (!moving) {
    updates.addEventListener("frame", paint);
    return () => updates.removeEventListener("frame", paint);
  }
  const interval = window.setInterval(() => {
    if (!document.hidden) paint();
  }, 1000 / fps);
  return () => window.clearInterval(interval);
}
export type Texture = HTMLImageElement | ImageBitmap;
type Asset = { src: string; source?: Texture | null; loaded: Promise<void> };
const images = new Map<string, Asset>();

// Image.decode() can defer WebP rasterization until the first canvas read.
// Decode a blob into an ImageBitmap instead, so compositing the first frame
// or extracting one tiny portrait never has to unpack the full sheet.
async function decode(src: string): Promise<Texture | null> {
  if (typeof createImageBitmap !== "undefined") {
    try {
      const response = await fetch(src);
      if (response.ok) return await createImageBitmap(await response.blob());
    } catch {
      // Some WebViews allow <img> but deny fetch for packaged artwork.
    }
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function bitmap(url: string): Asset {
  const src = new URL(url, document.baseURI).href;
  let asset = images.get(src);
  if (asset) images.delete(src);
  else {
    // Keep the active map, actors and one cut-in warm. Mounted scenes
    // retain their own references, so eviction never closes a live bitmap.
    if (images.size >= 5) images.delete(images.keys().next().value!);
    const entry: Asset = {
      src,
      loaded: decode(src).then((image) => {
        entry.source = image;
      }),
    };
    asset = entry;
  }
  images.set(src, asset);
  return asset;
}

export function whenReady(assets: Asset[], paint: () => void) {
  let cancelled = false;
  if (assets.every((asset) => asset.source)) paint();
  else
    void Promise.all(assets.map((asset) => asset.loaded)).then(() => {
      if (!cancelled && assets.every((asset) => asset.source)) paint();
    });
  return () => {
    cancelled = true;
  };
}

let worker: Worker | null | undefined;
let busy = false;
let lastTick = -1;
let frame: Frame | undefined;
let fallback: { scene: Landscape; box: Screen; bitmap: CanvasImageSource } | undefined;

function stopWorker() {
  worker?.terminate();
  worker = null;
  frame?.bitmap.close();
  frame = undefined;
  busy = false;
  updates.dispatchEvent(new Event("frame"));
}
function prepare() {
  if (typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") return null;
  try {
    const engine = new Worker(new URL("./scenery.worker.ts", import.meta.url), { type: "module" });
    engine.onmessage = ({ data }: MessageEvent<Frame | null>) => {
      if (!data) {
        stopWorker();
        return;
      }
      frame?.bitmap.close();
      frame = data;
      busy = false;
      updates.dispatchEvent(new Event("frame"));
    };
    engine.onerror = stopWorker;
    return engine;
  } catch {
    return null;
  }
}

function covers(box: Screen, view: Screen) {
  return (
    box.x <= view.x &&
    box.y <= view.y &&
    box.x + box.width >= view.x + view.width &&
    box.y + box.height >= view.y + view.height
  );
}

let localStill: { image: Asset; canvas: CanvasImageSource } | undefined;

// A world-aligned low-resolution stage keeps texels fixed during camera
// pans. Scale once with nearest-neighbour sampling, leaving the touch HUD
// at device resolution. The visible canvas retains its native tap bounds.
const stages = new WeakMap<HTMLCanvasElement, CanvasRenderingContext2D>();
export function drawPixels(
  canvas: HTMLCanvasElement,
  view: Screen,
  cell: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  let ctx = stages.get(canvas);
  if (!ctx) {
    ctx = document.createElement("canvas").getContext("2d")!;
    stages.set(canvas, ctx);
  }
  const x = Math.floor(view.x / cell) * cell,
    y = Math.floor(view.y / cell) * cell;
  const w = Math.ceil(view.width / cell) + 1,
    h = Math.ceil(view.height / cell) + 1;
  if (ctx.canvas.width !== w || ctx.canvas.height !== h) {
    ctx.canvas.width = w;
    ctx.canvas.height = h;
  }
  ctx.setTransform(1 / cell, 0, 0, 1 / cell, -x / cell, -y / cell);
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  const mode = ctx.canvas.dataset.scenery;
  if (mode && canvas.dataset.scenery !== mode) canvas.dataset.scenery = mode;
  const output = canvas.getContext("2d")!;
  output.imageSmoothingEnabled = false;
  const sx = canvas.width / view.width,
    sy = canvas.height / view.height;
  output.drawImage(
    ctx.canvas,
    Math.round((x - view.x) * sx),
    Math.round((y - view.y) * sy),
    w * cell * sx,
    h * cell * sy,
  );
}

export function environment(
  c: CanvasRenderingContext2D,
  image: Asset,
  scene: Landscape,
  screen: Screen,
  seconds: number | null,
) {
  if (!image.source) return;
  if (worker === undefined) worker = prepare();
  if (seconds === null) {
    let poster: CanvasImageSource | undefined;
    if (worker) {
      if (frame?.scene === scene && frame.still) poster = frame.bitmap;
      else if (!busy) {
        busy = true;
        worker.postMessage({
          scene,
          src: image.src,
          still: true,
          box: { x: 0, y: 0, width: WIDTH, height: HEIGHT },
        });
      }
    } else {
      if (localStill?.image !== image) localStill = { image, canvas: stillMap(scene, image.source) };
      poster = localStill.canvas;
    }
    c.canvas.dataset.scenery = poster ? "still" : "loading";
    c.drawImage(poster ?? image.source, 0, 0, WIDTH, HEIGHT);
    return;
  }
  // Keep one request in flight. The camera and actors advance immediately,
  // even on a phone that takes several frames to animate the next gust.
  const tick = Math.floor(seconds * (worker ? fps : 12));
  const previous = worker ? frame : fallback;
  if (
    !busy &&
    (frame?.still || lastTick !== tick || previous?.scene !== scene || !covers(previous.box, screen))
  ) {
    lastTick = tick;
    const pad = scene === "spring" || scene === "gate" ? 0 : 32;
    const width = Math.min(WIDTH, Math.ceil(screen.width) + 2 * pad);
    const height = Math.min(HEIGHT, Math.ceil(screen.height) + 2 * pad);
    const box = {
      x: Math.max(0, Math.min(WIDTH - width, Math.floor(screen.x) - pad)),
      y: Math.max(0, Math.min(HEIGHT - height, Math.floor(screen.y) - pad)),
      width,
      height,
    };
    const job = { scene, box, time: seconds };
    const url = scene === "spring" || scene === "gate" ? undefined : backgrounds[scene];
    if (worker) {
      busy = true;
      worker.postMessage({ ...job, src: image.src, backingSrc: url && new URL(url, document.baseURI).href });
    } else {
      const backing = url && !prepared(scene) ? bitmap(url) : undefined;
      // Hold the original still while the extra image loads. A missing
      // backing may degrade the edge effect but never hides the map.
      if (!backing || backing.source !== undefined) {
        fallback = { scene, box, bitmap: paint(job, image.source, backing?.source ?? undefined) };
      }
    }
  }
  const current = worker ? frame : fallback;
  if (!frame?.still && current?.scene === scene && covers(current.box, screen)) {
    const { x, y, width, height } = current.box;
    const mode = worker ? "worker" : "local";
    if (c.canvas.dataset.scenery !== mode) c.canvas.dataset.scenery = mode;
    c.drawImage(current.bitmap, x, y, width, height);
  } else {
    // A fast, pixel-scaled first paint keeps input live while the worker
    // computes the palette and the motion masks for a new map.
    c.canvas.dataset.scenery = "loading";
    c.drawImage(image.source, 0, 0, WIDTH, HEIGHT);
  }
}

import { WIDTH, HEIGHT, type Landscape } from "./scenery";
import { paint, prepared, type Screen, type Frame } from "./effects";
import hollow from "./art/behind-hollow.webp";
import watch from "./art/behind-watch.webp";
import ruins from "./art/behind-ruins.webp";

const backgrounds = { hollow, watch, ruins };

export const fps = 24;
const images = new Map<string, HTMLImageElement>();
export function bitmap(src: string) {
  let img = images.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    images.set(src, img);
  }
  return img;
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

export function environment(
  c: CanvasRenderingContext2D,
  image: HTMLImageElement,
  scene: Landscape,
  screen: Screen,
  seconds: number | null,
) {
  if (seconds === null) {
    c.canvas.dataset.scenery = "still";
    c.drawImage(image, 0, 0, WIDTH, HEIGHT);
    return;
  }
  if (worker === undefined) worker = prepare();
  // Keep one request in flight. The camera and actors advance immediately,
  // even on a phone that takes several frames to animate the next gust.
  const tick = Math.floor(seconds * (worker ? fps : 12));
  const previous = worker ? frame : fallback;
  if (!busy && (lastTick !== tick || previous?.scene !== scene || !covers(previous.box, screen))) {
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
      if (!backing || backing.complete) {
        fallback = { scene, box, bitmap: paint(job, image, backing?.naturalWidth ? backing : undefined) };
      }
    }
  }
  const current = worker ? frame : fallback;
  if (current?.scene === scene && covers(current.box, screen)) {
    const { x, y, width, height } = current.box;
    const mode = worker ? "worker" : "local";
    if (c.canvas.dataset.scenery !== mode) c.canvas.dataset.scenery = mode;
    c.drawImage(current.bitmap, x, y, width, height);
  } else c.drawImage(image, 0, 0, WIDTH, HEIGHT);
}

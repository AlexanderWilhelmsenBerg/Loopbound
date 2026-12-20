import { paint, prepared, stillMap, type Request } from "./effects";

// Decode packaged art here. Even a promise-returning createImageBitmap(img)
// on the UI thread can synchronously decode a large WebP during a scene cut.
async function decode(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Scenery unavailable");
  return createImageBitmap(await response.blob());
}
self.onmessage = async ({
  data,
}: MessageEvent<
  (Request | (Omit<Request, "time"> & { still: true })) & { src: string; backingSrc?: string }
>) => {
  const { src, backingSrc, scene, box } = data;
  let source: ImageBitmap | undefined;
  let backing: ImageBitmap | undefined;
  try {
    if (!prepared(scene)) {
      source = await decode(src);
      // Optional scenery must not disable the worker for other maps.
      if (backingSrc) backing = await decode(backingSrc).catch(() => undefined);
    }
    const still = "still" in data;
    const canvas = (still ? stillMap(scene, source) : paint(data, source, backing)) as OffscreenCanvas;
    const bitmap = canvas.transferToImageBitmap();
    self.postMessage({ scene, box, bitmap, still }, { transfer: [bitmap] });
  } catch {
    // Older WebViews can deny worker access to bundled files. Use the
    // already-loaded image and the same renderer on the main thread.
    self.postMessage(null);
  } finally {
    source?.close();
    backing?.close();
  }
};

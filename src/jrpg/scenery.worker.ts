import { paint, prepared, type Request } from "./effects";

// Decode packaged art here. Even a promise-returning createImageBitmap(img)
// on the UI thread can synchronously decode a large WebP during a scene cut.
self.onmessage = async ({ data }: MessageEvent<Request & { src: string }>) => {
  const { src, scene, box } = data;
  let source: ImageBitmap | undefined;
  try {
    if (!prepared(scene)) {
      const response = await fetch(src);
      if (!response.ok) throw new Error("Scenery unavailable");
      source = await createImageBitmap(await response.blob());
    }
    const canvas = paint(data, source) as OffscreenCanvas;
    const bitmap = canvas.transferToImageBitmap();
    self.postMessage({ scene, box, bitmap }, { transfer: [bitmap] });
  } catch {
    // Older WebViews can deny worker access to bundled files. Use the
    // already-loaded image and the same renderer on the main thread.
    self.postMessage(null);
  } finally {
    source?.close();
  }
};

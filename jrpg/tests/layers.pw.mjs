import { test, expect } from "@playwright/test";
import { build } from "vite";
import { fileURLToPath } from "node:url";
import { readFile, readdir } from "node:fs/promises";

test("each field recomposes pixel for pixel from independently removable layers", async ({ page }) => {
  // Exercise the real decoder and Path2D implementation in Chromium without
  // shipping a test hook, fixtures or debug controls inside the APK.
  const [bundle] = await build({
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      lib: {
        entry: fileURLToPath(new URL("../../src/jrpg/maps/layers.ts", import.meta.url)),
        formats: ["iife"],
        name: "FieldLayers",
      },
    },
  });
  await page.addScriptTag({ content: bundle.output[0].code });
  const assets = new URL("../dist/assets/", import.meta.url);
  const files = await readdir(assets);
  for (const [zone, part, px, py] of [
    ["hollow", "pack", 918, 658],
    ["watch", "bridge", 775, 580],
    ["ruins", "altar", 774, 213],
  ]) {
    const original = await readFile(new URL("../../src/jrpg/art/" + zone + ".webp", import.meta.url));
    const file = files.find((name) => name.startsWith(zone + "-") && name.endsWith(".webp"));
    expect(file).toBeTruthy();
    expect(original.equals(await readFile(new URL(file, assets)))).toBe(true);
    const result = await page.evaluate(
      async ({ zone, part, px, py, url }) => {
        const { WIDTH, HEIGHT, traceLayers, separate, compose } = window.FieldLayers;
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = WIDTH;
        canvas.height = HEIGHT;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(image, 0, 0);
        const rgba = ctx.getImageData(0, 0, WIDTH, HEIGHT).data;
        const before = new Uint32Array(rgba.buffer);
        const layers = separate(zone, rgba, traceLayers(ctx, zone));
        const without = compose(layers.filter((l) => l.part !== part));
        const restored = compose(layers);
        const anchor = py * WIDTH + px;
        let mismatches = 0,
          removed = 0;
        for (let i = 0; i < before.length; i++) {
          if (before[i] !== restored.source[i]) mismatches++;
          if (before[i] !== without.source[i]) removed++;
        }
        return {
          dimensions: [image.naturalWidth, image.naturalHeight],
          parts: layers.map((l) => l.part),
          pixels: layers.reduce((n, l) => n + l.pixels.length, 0),
          missing: without.source[anchor] === 0,
          selected: layers.find((l) => l.part === part)?.pixels.length,
          removed,
          mismatches,
        };
      },
      { zone, part, px, py, url: "data:image/webp;base64," + original.toString("base64") },
    );
    expect(result.dimensions).toEqual([1536, 1024]);
    expect(result.parts).toEqual(
      expect.arrayContaining(["terrain", "grass", "canopy", "undergrowth", "waterfalls", part]),
    );
    expect(result.pixels).toBe(1536 * 1024);
    expect(result.missing).toBe(true);
    expect(result.removed).toBe(result.selected);
    expect(result.mismatches, zone).toBe(0);
  }
});

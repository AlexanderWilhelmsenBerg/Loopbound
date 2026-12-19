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
  async function packaged(name) {
    const bytes = await readFile(new URL("../../src/jrpg/art/" + name + ".webp", import.meta.url));
    const file = files.find((file) => file.startsWith(name + "-") && file.endsWith(".webp"));
    expect(file).toBeTruthy();
    expect(bytes.equals(await readFile(new URL(file, assets)))).toBe(true);
    return "data:image/webp;base64," + bytes.toString("base64");
  }
  for (const [zone, part, px, py] of [
    ["hollow", "pack", 918, 658],
    ["watch", "bridge", 775, 580],
    ["ruins", "chest", 1367, 454],
  ]) {
    const result = await page.evaluate(
      async ({ zone, part, px, py, url, backing }) => {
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
        const hidden = new Image();
        hidden.src = backing;
        await hidden.decode();
        ctx.drawImage(hidden, 0, 0);
        const behind = new Uint32Array(ctx.getImageData(0, 0, WIDTH, HEIGHT).data.buffer);
        const without = compose(
          layers.filter((l) => l.part !== part),
          before.length,
          behind,
        );
        const restored = compose(layers, before.length, behind);
        const expected = before.slice();
        const removedLayer = layers.find((l) => l.part === part);
        for (const i of removedLayer.positions) expected[i] = behind[i];
        const anchor = py * WIDTH + px;
        let mismatches = 0,
          exposedErrors = 0;
        for (let i = 0; i < before.length; i++) {
          if (before[i] !== restored.source[i]) mismatches++;
          if (expected[i] !== without.source[i] || without.source[i] >>> 24 !== 255) exposedErrors++;
        }
        return {
          dimensions: [image.naturalWidth, image.naturalHeight],
          parts: layers.map((l) => l.part),
          pixels: layers.reduce((n, l) => n + l.pixels.length, 0),
          hiddenSize: [hidden.naturalWidth, hidden.naturalHeight],
          exposed: without.source[anchor] === behind[anchor] && behind[anchor] !== before[anchor],
          exposedErrors,
          mismatches,
        };
      },
      { zone, part, px, py, url: await packaged(zone), backing: await packaged("behind-" + zone) },
    );
    expect(result.dimensions).toEqual([1536, 1024]);
    expect(result.parts).toEqual(
      expect.arrayContaining(["terrain", "grass", "canopy", "undergrowth", "waterfalls", part]),
    );
    expect(result.pixels).toBe(1536 * 1024);
    expect(result.hiddenSize).toEqual(result.dimensions);
    expect(result.exposed).toBe(true);
    expect(result.exposedErrors, zone).toBe(0);
    expect(result.mismatches, zone).toBe(0);
  }
});

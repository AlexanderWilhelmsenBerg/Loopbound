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

async function loadEffects(page) {
  for (const [name, entry] of [
    ["Scenery", "scenery"],
    ["Effects", "effects"],
    ["Light", "lighting"],
  ]) {
    const [bundle] = await build({
      configFile: false,
      logLevel: "error",
      build: {
        write: false,
        lib: {
          entry: fileURLToPath(new URL("../../src/jrpg/" + entry + ".ts", import.meta.url)),
          formats: ["iife"],
          name,
        },
      },
    });
    await page.addScriptTag({ content: bundle.output[0].code });
  }
}

async function fieldArt(zone) {
  return Promise.all(
    [zone, "behind-" + zone].map(async (name) => {
      const file = await readFile(new URL("../../src/jrpg/art/" + name + ".webp", import.meta.url));
      return "data:image/webp;base64," + file.toString("base64");
    }),
  );
}

test("gusts touch isolated plants and each hearth has twelve distinct poses over fixed ground", async ({
  page,
}) => {
  await loadEffects(page);
  for (const [zone, x, y] of [
    ["hollow", 779, 660],
    ["watch", 115, 167],
    ["ruins", 773, 192],
  ]) {
    const urls = await fieldArt(zone);
    const result = await page.evaluate(
      async ({ zone, x, y, urls }) => {
        const [image, backing] = await Promise.all(
          urls.map(async (src) => {
            const img = new Image();
            img.src = src;
            await img.decode();
            return img;
          }),
        );
        const { layer, source } = window.Scenery.scenery(image, zone, backing);
        const box =
          zone === "hollow"
            ? { x: 356, y: 510, width: 719, height: 332 }
            : { x: 0, y: 0, width: 1024, height: 512 };
        const { width, height } = box;
        let moss = 0,
          animated = 0;
        const flames = new Set(),
          reflected = new Set();
        for (let frame = 0; frame < 12; frame++) {
          const time = frame / 12;
          const canvas = window.Effects.paint({ scene: zone, box, time }, image, backing);
          const ctx = canvas.getContext("2d");
          const sample = (x, y, w, h) => ctx.getImageData(x - box.x, y - box.y, w, h).data;
          // The core stays below the first ember and above the stationary rim.
          flames.add(sample(x - 8, y - 23, 16, 21).join());
          const data = new Uint32Array(sample(box.x, box.y, width, height).buffer);
          for (let dy = 0; dy < height; dy++)
            for (let dx = 0; dx < width; dx++) {
              const i = (box.y + dy) * 1536 + box.x + dx;
              if (data[dy * width + dx] === source[i]) continue;
              if (layer[i] === window.Scenery.LEAVES) animated++;
              if (zone === "hollow" && Math.abs(box.x + dx - 425) < 6 && Math.abs(box.y + dy - 697) < 4)
                moss++;
            }
          // On a constant grey plate this measures the light itself, independent of the flames.
          ctx.fillStyle = "#555";
          ctx.fillRect(0, 0, width, height);
          ctx.save();
          ctx.translate(-box.x, -box.y);
          window.Light.illuminate(ctx, zone, box, time);
          ctx.restore();
          reflected.add(sample(x + 26, y + 6, 20, 12).join());
        }
        return {
          moss,
          coverage: animated / (width * height * 12),
          flames: flames.size,
          light: reflected.size,
        };
      },
      { zone, x, y, urls },
    );
    expect(result.flames, zone).toBe(12);
    expect(result.light, zone).toBeGreaterThan(6);
    expect(result.coverage, zone).toBeGreaterThan(0.005);
    expect(result.coverage, zone).toBeLessThan(0.24);
    expect(result.moss, zone).toBe(0);
  }
});

// Only count movement that survives reduction to the field grid. Measure
// the unlit plate so a light pulse or actor cannot hide a frozen canopy.
test("wind and current move visible clusters on every map at phone scale", async ({ page }) => {
  await loadEffects(page);
  for (const [scene, samples] of [
    [
      "hollow",
      [
        ["tree", 1080, 420, 110, 84, 0.04],
        ["fern", 622, 774, 88, 50, 0.04],
        ["grass", 586, 652, 114, 74, 0.065],
        ["spring", 1294, 292, 134, 80, 0.22],
        ["falls", 1390, 150, 26, 88, 0.4],
        ["moss", 418, 690, 14, 10, 0],
      ],
    ],
    [
      "watch",
      [
        ["tree", 474, 130, 114, 90, 0.04],
        ["river", 690, 384, 100, 116, 0.3],
        ["planks", 722, 560, 76, 42, 0],
      ],
    ],
    [
      "ruins",
      [
        ["tree", 1210, 694, 102, 70, 0.04],
        ["falls", 1312, 248, 40, 66, 0.4],
        ["river", 176, 360, 38, 60, 0.3],
      ],
    ],
  ]) {
    const scores = await page.evaluate(
      async ({ scene, samples, urls }) => {
        const [image, backing] = await Promise.all(
          urls.map(async (src) => {
            const img = new Image();
            img.src = src;
            await img.decode();
            return img;
          }),
        );
        const box = { x: 0, y: 0, width: 1536, height: 1024 };
        const ctx = new OffscreenCanvas(768, 512).getContext("2d", { willReadFrequently: true });
        ctx.imageSmoothingEnabled = false;
        const previous = [],
          scores = samples.map(() => 0);
        const frames = 16;
        for (let n = 0; n <= frames; n++) {
          const canvas = window.Effects.paint({ scene, box, time: n / 4 }, image, backing);
          ctx.drawImage(canvas, 0, 0, 768, 512);
          samples.forEach(([, x, y, w, h], i) => {
            const pixels = ctx.getImageData(x / 2, y / 2, w / 2, h / 2).data;
            if (n) {
              let moved = 0;
              const before = previous[i];
              for (let j = 0; j < pixels.length; j += 4) {
                const delta = Math.max(
                  Math.abs(pixels[j] - before[j]),
                  Math.abs(pixels[j + 1] - before[j + 1]),
                  Math.abs(pixels[j + 2] - before[j + 2]),
                );
                if (delta >= 24) moved++;
              }
              scores[i] += (moved * 4) / pixels.length / frames;
            }
            previous[i] = pixels;
          });
        }
        return scores;
      },
      { scene, samples, urls: await fieldArt(scene) },
    );
    samples.forEach(([part, , , , , minimum], i) => {
      const measured = expect(scores[i], scene + " " + part);
      if (minimum) measured.toBeGreaterThan(minimum);
      else measured.toBe(0);
    });
  }
});

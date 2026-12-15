// Render the game's own layers in a disposable browser profile. Nothing is
// loaded from the player's save, and no gallery art ships in the game bundle.
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";
import { start } from "../tests/e2e/player-fixture.mjs";

const output = "output/Act-I-maps";
const plans = JSON.parse(readFileSync("src/ui/maps/areaLayouts.json", "utf8"));
const names = {
  amulet_hollow: "The Hollow", village_bellhollow: "Bellhollow",
  wizard_tower_inner: "Ritual Chamber", vane_study: "Vane’s Study",
};
const order = [
  "orchard_row", "orchard_gate", "briar_lane", "creek_ford", "fallen_oak",
  "amulet_hollow", "village_bellhollow", "forest_path", "old_mill", "bell_relay",
  "witch_clearing", "ridge_beacon", "slate_quarry", "charcoal_ring", "bandit_camp",
  "wizard_tower_outer", "wizard_tower_inner", "vane_study",
];
for (const folder of ["full", "backgrounds"]) mkdirSync(output + "/" + folder, { recursive: true });

async function capture(page, id, folder) {
  const source = page.locator(".map-canvas > svg");
  await source.waitFor({ state: "visible", timeout: 10000 });
  await source.evaluate(async (original, { id, bare }) => {
    const svg = original.cloneNode(true);
    svg.id = "map-print";
    svg.style.cssText = "display:block;position:fixed;inset:0;width:1536px;height:1024px;z-index:2147483647;background:#181923";
    svg.querySelectorAll('[data-map-character="protagonist"], [data-map-lighting]').forEach(node => node.remove());
    if (bare) {
      if (id === "village_bellhollow" || id === "amulet_hollow") {
        const keep = new Set(["painted-terrain", "ground", "paths", "farm-track", "yard-paths"]);
        for (const node of [...svg.children]) {
          if (!keep.has(node.dataset.mapLayer) && !node.querySelector('[data-map-layer="paths"]')) node.remove();
        }
      } else if (id === "wizard_tower_inner" || id === "vane_study") {
        const room = svg.querySelector("image[data-map-art]");
        if (id === "vane_study") {
          room.setAttribute("href", "/art-previews/map-sources/empty-study.png");
          room.setAttribute("preserveAspectRatio", "none");
        }
        svg.replaceChildren(room);
      } else {
        svg.querySelectorAll('[data-map-layer="paths"], [data-map-layer="landmarks"], [data-map-character], [data-map-art]').forEach(node => node.remove());
      }
    }
    if (!svg.querySelector("image[href]")) throw new Error("No terrain in " + id);
    const urls = new Set([...svg.querySelectorAll("image")].map(node => node.href.baseVal));
    await Promise.all([...urls].map(async url => {
      if (!url) throw new Error("Missing image in " + id);
      const probe = new Image();
      probe.src = url;
      await probe.decode();
    }));
    document.body.appendChild(svg);
  }, { id, bare: folder === "backgrounds" });
  const printed = page.locator("#map-print");
  await printed.screenshot({ path: output + "/" + folder + "/" + id + ".png", animations: "disabled", timeout: 12000 });
  await printed.evaluate(node => node.remove());
}

const server = await createServer({ cacheDir: "node_modules/.map-export", server: { host: "127.0.0.1", port: 4199 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch();
  const page = await browser.newPage({ baseURL: server.resolvedUrls.local[0], reducedMotion: "reduce" });
  const { save, load } = await start(page);
  await page.setViewportSize({ width: 1536, height: 1024 });
  Object.assign(save.flags, { bram_shelter_known: true, orm_alder_shelf_known: true });
  save.persistent.journal.topics.push("topic_bandit_watch_window");
  for (const id of order) {
    console.log(id);
    const prologue = plans[id]?.columns === 24;
    save.flags.wore_amulet_once = !prologue;
    save.loop.loopNumber = prologue ? 1 : 2;
    const region = id === "vane_study" ? "wizard_tower_inner" : id;
    save.loop.currentRegionId = region;
    save.loop.worldState = {
      camp_infiltrated: true, amulet_drop_seen: true, trail_found: true,
      chase_started: prologue && id !== "orchard_row", raid_happened: id !== "orchard_row",
      wounded_traveler: id === "village_bellhollow" ? "in_bed" : "bleeding",
    };
    save.persistent.progress["explore_" + region] = 100;
    save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = id === "bell_relay" ? 7 * 3600 : 0;
    await load();
    if (id === "wizard_tower_outer") await page.getByRole("button", { name: "Grounds", exact: true }).click();
    if (id === "vane_study") await page.getByRole("button", { name: "Vane’s study", exact: true }).click();
    await capture(page, id, "backgrounds");
    await capture(page, id, "full");
  }
} finally {
  await browser?.close();
  await server.close();
}

const entries = order.map(id => ({ id, title: plans[id]?.title ?? names[id] }));
writeFileSync(output + "/maps.json", JSON.stringify(entries, null, 2) + "\n");
const template = readFileSync(new URL("./map-gallery.html", import.meta.url), "utf8");
writeFileSync(output + "/index.html", template.replace("/*MAPS*/[]", () => JSON.stringify(entries).replaceAll("<", "\\u003c")));

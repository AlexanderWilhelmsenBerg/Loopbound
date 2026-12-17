import { expect, test } from "@playwright/test";
import { start } from "./player-fixture.mjs";

const art = (map, name) => map.locator(`[data-map-art="${name}"]`);
const stop = (map, name) => map.getByRole("button", { name: `Select ${name} on map`, exact: true });

test("the painted orchard only shows physical raid evidence after the raid", async ({ page }) => {
  const { save, load } = await start(page);
  save.flags.wore_amulet_once = false;
  save.loop.loopNumber = 1;
  save.loop.currentRegionId = "orchard_row";
  await load();

  const map = page.getByRole("region", { name: "Orchard Row map" });
  await expect(map.locator('[data-terrain="orchard_row.webp"]')).toBeVisible();
  await expect(art(map, "basket")).toBeVisible();
  await expect(art(map, "spill")).toHaveCount(0);
  await expect(art(map, "brokenHedge")).toHaveCount(0);
  await expect(art(map, "hoof")).toHaveCount(0);
  await expect(stop(map, "Broken hedge")).toHaveCount(0);

  save.loop.worldState.raid_happened = true;
  await load();
  await expect(art(map, "basket")).toHaveCount(0);
  await expect(art(map, "spill")).toBeVisible();
  await expect(art(map, "brokenHedge")).toBeVisible();
  await expect(art(map, "hoof")).toHaveCount(4);
  await stop(map, "Broken hedge").click();
  await expect(map.getByText(/hoofprints cuts through the hedge/)).toBeVisible();

  delete save.loop.worldState.raid_happened;
  await load();
  await expect(art(map, "basket")).toBeVisible();
  await expect(art(map, "brokenHedge")).toHaveCount(0);
  await expect(stop(map, "Broken hedge")).toHaveCount(0);
});

test("stile and mill artwork keeps separate field stops without doubled props", async ({ page }) => {
  const { save, load } = await start(page);
  save.flags.wore_amulet_once = false;
  save.loop.loopNumber = 1;
  save.loop.currentRegionId = "orchard_gate";
  Object.assign(save.loop.worldState, { raid_happened: true, chase_started: true });
  await load();

  const stile = page.getByRole("region", { name: "The Old Stile map" });
  await expect(stile.locator('[data-terrain="orchard_gate.webp"]')).toBeVisible();
  await expect(art(stile, "fence")).toHaveCount(0);
  await stop(stile, "Broken stile").click();
  await expect(stile.getByText(/rails have split/)).toBeVisible();
  await stop(stile, "Narrow gap").click();
  await expect(stile.getByText(/Most of the riders stayed together/)).toBeVisible();

  save.flags.wore_amulet_once = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "old_mill";
  await load();
  const mill = page.getByRole("region", { name: "Old Mill map" });
  await expect(mill.locator('[data-terrain="old_mill.webp"]')).toBeVisible();
  await expect(art(mill, "wheel")).toHaveCount(0);
  for (const name of ["Intake", "Millwheel", "Tailrace", "Side channel", "Village road"]) {
    await expect(stop(mill, name)).toBeVisible();
  }
  await stop(mill, "Side channel").click();
  await expect(mill.getByText(/narrow run is nearly dry/)).toBeVisible();
});

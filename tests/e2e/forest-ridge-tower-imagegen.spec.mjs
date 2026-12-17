import { test, expect } from "@playwright/test";
import { start } from "./player-fixture.mjs";

test("painted forest, ridge and tower grounds keep conditional landmarks", async ({ page }) => {
  const { save, load } = await start(page);
  const map = (name) => page.getByRole("region", { name: name + " map" });
  const visit = async (id, name) => {
    save.loop.currentRegionId = id;
    await load();
    if (id === "wizard_tower_outer") {
      const selector = page.getByRole("group", { name: "Tower approach" });
      await selector.getByRole("button", { name: "Gate", exact: true }).click();
      await expect(page.locator('[data-map-art="tower-base"]')).toHaveAttribute("href", /wizard_tower_outer/);
      await expect(page.locator('[data-map-layer="outer-glyphs"]')).toBeVisible();
      await expect(page.locator('[data-map-layer="open-tower-gate"]')).toHaveCount(save.loop.worldState.gate_open ? 1 : 0);
      await selector.getByRole("button", { name: "Grounds" }).click();
    }
    const image = map(name).locator(`[data-terrain="${id}.webp"]`);
    await expect(image).toBeVisible();
    const href = await image.getAttribute("href");
    expect((await page.request.get(new URL(href, page.url()).href)).ok()).toBe(true);
  };
  await visit("forest_path", "Forest Path");
  await map("Forest Path").getByRole("button", { name: "Select Torn cloth on map" }).click();
  await map("Forest Path").getByRole("button", { name: "Select Cart bend on map" }).click();
  await expect(map("Forest Path").locator('[data-map-overlay="cleared-cart-bank"]')).toHaveCount(0);
  save.loop.worldState.orm_shelf_closed_this_loop = true;
  await visit("forest_path", "Forest Path");
  await expect(map("Forest Path").locator('[data-map-overlay="cleared-cart-bank"]')).toBeVisible();
  await visit("ridge_beacon", "Ridge Beacon");
  await map("Ridge Beacon").getByRole("button", { name: "Select Eastern saddle on map" }).click();
  await map("Ridge Beacon").getByRole("button", { name: "Select Service slate on map" }).click();
  await expect(map("Ridge Beacon").locator('[data-map-art="beacon"]')).toHaveCount(0);
  await visit("wizard_tower_outer", "Tower Approach");
  const tower = map("Tower Approach");
  const marker = (name) => tower.getByRole("button", { name: "Select " + name + " on map" });
  await expect(marker("Field library")).toBeVisible();
  await expect(marker("Dry cistern")).toHaveCount(0);
  await expect(tower.locator('[data-map-overlay="cistern-stone-cover"]')).toBeVisible();
  await expect(marker("Glyph seam")).toHaveCount(0);
  save.loop.worldState.gate_open = true;
  save.persistent.journal.topics.push("poi_tower_dry_cistern", "poi_tower_supply_track", "poi_tower_glyph_seam");
  await visit("wizard_tower_outer", "Tower Approach");
  await expect(tower.locator('[data-map-layer="open-tower-gate"]')).toBeVisible();
  await expect(marker("Dry cistern")).toBeVisible();
  await expect(tower.locator('[data-map-overlay="cistern-stone-cover"]')).toHaveCount(0);
  await expect(marker("Glyph seam")).toBeVisible();
  await expect(tower.locator('[data-map-trail="poi_tower_supply_track"]')).toBeVisible();
});

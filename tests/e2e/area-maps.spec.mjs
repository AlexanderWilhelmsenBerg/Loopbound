import { test, expect } from "@playwright/test";
import { start } from "./player-fixture.mjs";

test("the cart bend keeps the descent across loops without revealing a distant death", async ({page}) => {
  const {save, load} = await start(page);
  save.loop.currentRegionId = "forest_path";
  await load();
  const map = page.getByRole("region", { name: "Forest Path map" });
  await expect(map).toBeVisible();
  await expect(map.locator('[data-map-layer="ground"]')).toHaveAttribute("data-terrain", "forest_path.webp");
  await expect(map.locator("[data-map-trail]")).toHaveCount(0);
  await expect(map.getByRole("button", { name: "Select Split yew on map" })).toHaveCount(0);
  await map.getByRole("button", {name:"Select Torn cloth on map"}).click();
  await expect(map.getByRole("link").first()).toBeVisible();
  await map.getByRole("link").first().click();
  await expect(page.locator("#world-action-act_find_bram_shelter")).toBeInViewport();
  save.flags.bram_shelter_known = true;
  save.loop.worldState.wounded_traveler = "dead";
  save.loop.loopNumber++;
  await load();
  await map.getByRole("button", { name: "Select Split yew on map" }).click();
  await expect(map).toContainText("I remember");
  await expect(map.locator('[data-map-trail="descent"]')).toBeVisible();
  await expect(map.locator('[data-map-trail="poi_forest_path_sidecut"]')).toHaveCount(0);
  await expect(map.locator('[data-map-art="resting-traveler"]')).toHaveCount(0);
  save.loop.worldState.bram_found_this_loop = true;
  await load();
  await expect(map.locator('[data-map-art="resting-traveler"]')).toHaveCount(1);
  await map.getByRole("button", { name: "Select Split yew on map" }).click();
  await expect(map).toContainText("too late");
});

test("the field sites follow their real appointment boundaries", async ({page}) => {
  test.setTimeout(90000);
  const {save, load} = await start(page);
  async function visit(id, hour) {
    save.loop.currentRegionId = id;
    save.loop.doomClock.elapsedSec = save.loop.inLoopClockSec = hour * 3600;
    await load();
    await expect(page.locator(".map-viewport")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  const art = id => page.locator(`[data-map-art="${id}"]`);
  const person = id => page.locator(`.map-canvas [data-map-character="${id}"]`);
  await visit("witch_clearing", 2.99);
  await expect(art("pen")).toBeVisible();
  await expect(page.locator('[data-terrain="witch_clearing.webp"]')).toBeVisible();
  await expect(art("house")).toHaveCount(0);
  await expect(art("track")).toHaveCount(0);
  await visit("witch_clearing", 3);
  await expect(art("openPen")).toBeVisible();
  await expect(art("pen")).toHaveCount(0);
  await expect(art("track")).toHaveCount(2);
  await expect(person("witch")).toBeVisible();
  await visit("ridge_beacon", 3);
  await expect(person("watchkeeper")).toHaveCount(0);
  await visit("ridge_beacon", 6);
  await expect(person("watchkeeper")).toBeVisible();
  await visit("bell_relay", 6.99);
  await expect(art("boat")).toHaveCount(0);
  await visit("bell_relay", 7);
  await expect(art("boat")).toBeVisible();
  await expect(art("floodBell").locator('[data-hammer="raised"]')).toBeVisible();
  await expect(art("bell").locator('[data-hammer="down"]')).toBeVisible();
  await expect(person("ferryman")).toBeVisible();
  await visit("bell_relay", 10);
  await expect(art("boat")).toHaveCount(0);
  await expect(art("shut")).toBeVisible();
});

test("the creek crossing stays unread until the bank is examined", async ({page}) => {
  const {save,load} = await start(page);
  save.flags.wore_amulet_once = false;
  save.loop.loopNumber = 1;
  save.loop.currentRegionId = "creek_ford";
  Object.assign(save.loop.worldState, { raid_happened: true, chase_started: true });
  await load();
  const print = page.locator('[data-map-art="hoof"]');
  await expect(page.getByRole("button", {name:"Select Churned bank on map"})).toBeVisible();
  await expect(print).toHaveCount(0);
  await expect(page.locator('[data-map-trail="read"]')).toHaveCount(0);
  await expect(page.getByRole("button", {name:"Select Far alder on map"})).toHaveCount(0);
  save.loop.worldState.trail_found = true;
  await load();
  await expect(print).toBeVisible();
  await expect(page.locator('[data-map-trail="read"]')).toBeVisible();
  await expect(page.getByRole("button", {name:"Select Far alder on map"})).toBeVisible();
});

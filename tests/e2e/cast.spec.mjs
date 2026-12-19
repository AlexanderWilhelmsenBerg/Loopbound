import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { start } from "./player-fixture.mjs";

test("Bellhollow residents share an idle without advancing the game or revealing the back lanes", async ({ page }) => {
  const { save, load } = await start(page);
  save.loop.currentRegionId = "village_bellhollow";
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await load();
  const person = id => page.locator('[data-map-character="' + id + '"]');
  await expect(person("poll")).toHaveCount(1);
  await expect(person("toren")).toBeVisible();
  await expect(person("brandon")).toHaveCount(0);
  await expect(person("lamplighter")).toHaveCount(0);
  await expect(person("grocer")).toBeVisible();
  const idle = person("poll").locator("[data-frame]");
  const time = await page.locator(".world-clock").textContent();
  const frame = await idle.getAttribute("data-frame");
  await page.clock.runFor(510);
  expect(await idle.getAttribute("data-frame")).not.toBe(frame);
  expect(await page.locator(".world-clock").textContent()).toBe(time);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(idle).toHaveAttribute("data-frame", "0");
  await page.clock.runFor(1000);
  await expect(idle).toHaveAttribute("data-frame", "0");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  save.settings.reduceMotion = true;
  save.loop.worldState.toren_transporting_bram_this_loop = true;
  save.persistent.journal.topics.push("poi_bellhollow_back_lanes", "poi_bellhollow_bell_loft");
  save.flags.pike_rope_guide_known = true;
  save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = 7 * 3600;
  await load();
  await expect(person("brandon")).toBeVisible();
  await expect(person("toren")).toHaveCount(0);
  await expect(person("orren_pike")).toHaveAttribute("data-map-art", "orren-at-loft");
  await expect(person("grocer")).toHaveCount(0);
  await expect(person("lamplighter")).toBeVisible();
  await page.clock.runFor(600);
  await expect(idle).toHaveAttribute("data-frame", "0");
});

test("the sentry watches only the discovered, uncleared west route", async ({ page }) => {
  const { save, load } = await start(page);
  save.loop.currentRegionId = "amulet_hollow";
  const sentry = page.locator('[data-map-character="sentry"]');
  await load();
  await expect(sentry).toHaveCount(0);
  const watchReveal = page.locator('[data-survey-area="poi_hollow_west_watch"]');
  await expect(watchReveal).toHaveCount(0);
  save.persistent.journal.topics.push("poi_hollow_west_watch");
  await load();
  await expect(sentry).toBeVisible();
  await expect(watchReveal).toHaveCount(1);
  await expect(sentry.locator('[data-overworld-sprite="sentry"]')).toBeVisible();
  save.loop.worldState.sentry_down = true;
  await load();
  await expect(sentry).toHaveCount(0);
  save.loop.worldState.sentry_down = false;
  save.loop.worldState.sentry_slipped = true;
  await load();
  await expect(sentry).toHaveCount(0);

  Object.assign(save.loop.worldState, {
    sentry_slipped: false, sentry_engaged: true, has_sword: true,
    "engine:forcedActionId": "act_fight_bandit_sentry",
  });
  await load();
  await expect(sentry).toHaveCount(0);
  const encounterSentry = page.getByRole("region", { name: "The Western Watch" })
    .locator('[data-scene-actor="sentry"]');
  await expect(encounterSentry).toBeVisible();
  await expect(encounterSentry.locator('[data-scene-sprite="sentry"]')).toBeVisible();
});

test("workshop scrubs shared idle keys and exports a reusable appearance", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 840 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/scripts/cast-workshop.html");
  const button = name => page.getByRole("button", { name, exact: true });
  await expect(button("Play")).toBeVisible();
  await button("Frame 4").click();
  await expect(page.locator(".stage [data-frame]")).toHaveAttribute("data-frame", "3");
  await page.getByLabel("Frame hold (ms)").fill("210");
  await page.getByLabel("Equipment").selectOption("lantern");
  await page.getByLabel("Headwear").selectOption("");
  await page.getByLabel("Character ID").fill("night_watch");
  await expect(page.locator('.stage [data-cast-layer="hat"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  async function output(name) {
    const result = page.waitForEvent("download");
    await button(name).click();
    return JSON.parse(readFileSync(await (await result).path(), "utf8"));
  }
  expect((await output("Export character")).night_watch).toMatchObject({ prop: "lantern", hat: "", head: "scruff" });
  expect((await output("Export timing"))[3]).toBe(210);
  await button("Reset layers").click();
  await expect(page.getByLabel("Equipment")).toHaveValue("pouchKnife");
  await button("Maren").click();
  await expect(page.getByLabel("Equipment")).toHaveValue("herbs");
});

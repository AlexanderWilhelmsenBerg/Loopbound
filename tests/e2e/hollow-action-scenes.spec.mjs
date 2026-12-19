import { expect, test } from "@playwright/test";
import { dismissDialogue, start } from "./player-fixture.mjs";

const watchTopic = "poi_hollow_west_watch";
const springTopic = "poi_hollow_spring";
const sentryId = "act_fight_bandit_sentry";
const springId = "act_fill_water_at_hollow_spring";

function stageHollow(save) {
  save.loop.currentRegionId = "amulet_hollow";
  save.loop.worldState.has_sword = true;
  save.loop.pendingDialogue = null;
  save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = 5 * 3600;
  save.settings.textScale = 1.3;
}

test("the optional sentry scene previews known choices before spending loop time", async ({ page }) => {
  const { save, load } = await start(page);
  stageHollow(save);
  await load();

  const row = page.locator("#world-action-" + sentryId);
  const worldClock = page.locator(".world-clock");
  const before = await worldClock.textContent();
  await row.getByRole("button", { name: "View encounter", exact: true }).click();
  const watch = page.getByRole("region", { name: "The Western Watch" });
  await expect(watch).toContainText("Choose an approach");
  await expect(watch.locator('[data-scene-actor="sentry"]')).toBeVisible();
  await expect(watch.locator('[data-scene-sprite="kestrel"]')).toBeVisible();
  await expect(page.locator(".hollow-scene-featured").locator(row)).toBeVisible();
  await expect(row.getByRole("button", { name: /Swordplay/ })).toBeEnabled();
  await expect(row.getByText(/Slip past him|Evocation/)).toHaveCount(0);
  await page.clock.runFor(2500);
  await expect(worldClock).toHaveText(before ?? "");
  await watch.getByRole("button", { name: "Back to Hollow", exact: true }).click();
  await expect(watch).toHaveCount(0);
  await expect(page.getByRole("region", { name: "The Hollow map" })).toBeVisible();
});

for (const [method, cue, status] of [
  ["Swordplay", "combat_melee", "Crossing blades"],
  ["Slip past him", "stealth", "Slipping past the sentry"],
  ["Evocation", "spellcast_evocation", "Weaving Evocation"],
]) {
  test(`the forced sentry scene stages ${method} through the existing encounter`, async ({ page }) => {
    const { save, load } = await start(page, "girl");
    if (method === "Evocation") await page.setViewportSize({ width: 844, height: 390 });
    stageHollow(save);
    save.flags.skill_shadowstep_known = true;
    save.flags.school_evocation_known = true;
    save.persistent.aptitude.evocation.level = 1;
    save.persistent.journal.topics.push(watchTopic);
    save.loop.resources.mana = 20;
    if (method === "Swordplay") save.settings.bladeStyle = "longKatana";
    Object.assign(save.loop.worldState, {
      sentry_hunt_active: true,
      sentry_engaged: true,
      "engine:forcedActionId": sentryId,
    });
    await load();

    const watch = page.getByRole("region", { name: "The Western Watch" });
    const row = page.locator("#world-action-" + sentryId);
    await expect(watch).toContainText("Choose an approach");
    await expect(watch.getByRole("button", { name: "Back to Hollow" })).toHaveCount(0);
    await expect(row.getByRole("group", { name: "Known approaches" }).getByRole("button"))
      .toHaveCount(3);
    await row.getByRole("button", { name: new RegExp("^" + method) }).click();
    if (method === "Evocation") await expect(row.getByText("6 Mana").first()).toBeVisible();
    await row.getByRole("button", { name: "Do it — " + method, exact: true }).click();
    await expect(watch).toHaveAttribute("data-scene-cue", cue);
    await expect(watch.getByRole("heading", { name: "The Western Watch" })).toBeFocused();
    await expect(watch.getByRole("status")).toHaveText(status);
    await expect(watch.locator('[data-character-variant="girl"]')).toBeVisible();
    await expect(watch.locator('[data-scene-sprite="wren"]')).toBeVisible();
    await expect(page.getByRole("button", { name: "Stop", exact: true })).toHaveCount(0);
    if (method === "Swordplay") {
      await expect(watch.locator('[data-player-layer="weapon"]')).toHaveAttribute("data-variant", "5");
    }
    if (method === "Slip past him") {
      const hero = watch.locator('[data-map-character="protagonist"]');
      await expect(hero).toHaveAttribute("data-pose", "walk");
      const startPosition = await hero.getAttribute("transform");
      await page.clock.runFor(2500);
      await expect(hero).not.toHaveAttribute("transform", startPosition ?? "");
    }
    await page.clock.runFor(14_000);
    if (method !== "Swordplay") {
      await dismissDialogue(page);
      await expect(watch).toHaveCount(0);
      await expect(page.getByRole("region", { name: "The Hollow map" })).toBeVisible();
    }
  });
}

test("Cold Spring stages the live water action and returns to the map on completion", async ({ page }) => {
  const { save, load } = await start(page);
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  stageHollow(save);
  save.persistent.journal.topics.push(springTopic);
  await load();

  const row = page.locator("#world-action-" + springId);
  const hollow = page.getByRole("region", { name: "The Hollow map" });
  const spring = page.getByRole("region", { name: "Cold Spring", exact: true });
  const zoom = hollow.getByRole("group", { name: "Hollow map zoom" });
  await zoom.getByRole("button", { name: "Zoom in" }).click();
  await hollow.getByRole("button", { name: "Cold Spring", exact: true }).click();
  await hollow.getByRole("link", { name: "Fill water at the Cold Spring" }).click();
  await expect(row).toBeFocused();
  await row.getByRole("button", { name: /^Fill water/ }).press("Enter");
  await expect(spring.getByRole("status")).toHaveText("Filling water");
  await expect(spring.locator('[data-scene-pose="gather"]')).toBeVisible();
  await expect(spring).toHaveAttribute("data-reduced-motion", "true");
  await expect(hollow).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.clock.runFor(5500);
  await expect(spring).toHaveCount(0);
  await expect(hollow).toBeVisible();
  await expect(hollow.getByRole("button", { name: "Cold Spring", exact: true }))
    .toHaveAttribute("aria-pressed", "true");
  await expect(zoom.getByRole("status")).toHaveText("150%");
  await expect(page.getByLabel("Carried supplies")).toContainText("Water ×2");
});

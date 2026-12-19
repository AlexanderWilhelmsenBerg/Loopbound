import { test, expect } from "@playwright/test";
import { start } from "./player-fixture.mjs";

test("returning to the map does not replay a previous meal", async ({ page }) => {
  const { save, nav, load } = await start(page);
  save.loop.currentRegionId = "village_bellhollow";
  save.loop.satiety = 50;
  save.loop.satietyDisclosed = true;
  save.loop.resources.food_ration = 1;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await load();
  const avatar = page.locator('[data-map-character="protagonist"]');
  await page.getByLabel("Carried supplies").getByRole("button", { name: "Eat" }).click();
  await expect(avatar).toHaveAttribute("data-pose", "eat");
  await page.clock.runFor(1_100);
  await expect(avatar).toHaveAttribute("data-pose", "idle");
  await nav.getByRole("button", { name: /Settings/ }).click();
  await nav.getByRole("button", { name: /World/ }).click();
  expect(await avatar.getAttribute("data-pose")).toBe("idle");
});

test("the player panel and tower animate the same action with independent equipment", async ({ page }) => {
  const { save, load } = await start(page, "girl");
  save.loop.currentRegionId = "wizard_tower_outer";
  save.loop.worldState.has_sword = true;
  save.flags.tower_counterstroke_known = true;
  save.persistent.aptitude.glyphs.level = 2;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await load();
  const avatar = page.locator('[data-map-character="protagonist"]');
  const panel = page.locator(".sprite-dock canvas");
  const pixels = () => panel.evaluate((canvas) => canvas.toDataURL());
  await expect(avatar).toHaveAttribute("data-pose", "armed");
  await expect(panel).toHaveAttribute("data-pose", "armed");
  await expect(avatar.locator('[data-player-layer="weapon"]')).toHaveCount(1);
  await expect(avatar.locator('[data-player-layer="spell"]')).toHaveCount(0);

  save.loop.activeTask = {
    kind: "action",
    id: "act_crack_tower_gate_lock",
    methodId: "method_solve",
    label: "Crack the gate's glyph lock",
    totalLoopSec: 1800,
    remainingLoopSec: 1800,
    animationCategory: "puzzle_glyphwork",
  };
  await load();
  await expect(avatar).toHaveAttribute("data-pose", "cast");
  await expect(panel).toHaveAttribute("data-pose", "cast");
  await expect(avatar.locator('[data-player-layer="weapon"]')).toHaveCount(0);
  await expect(avatar.locator('[data-player-layer="spell"]')).toHaveCount(1);
  await expect
    .poll(() =>
      panel.evaluate(
        (canvas) =>
          canvas
            .getContext("2d")
            .getImageData(0, 0, 64, 64)
            .data.filter((v, i) => i % 4 === 3 && v).length,
      ),
    )
    .toBeGreaterThan(300);
  const before = await pixels();
  const frame = await avatar.getAttribute("data-frame");
  await page.clock.runFor(400);
  expect(await pixels()).not.toEqual(before);
  expect(await avatar.getAttribute("data-frame")).not.toEqual(frame);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.runFor(150);
  const still = await pixels();
  const stillFrame = await avatar.getAttribute("data-frame");
  await page.clock.runFor(600);
  expect(await pixels()).toEqual(still);
  expect(await avatar.getAttribute("data-frame")).toEqual(stillFrame);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  save.settings.reduceMotion = true;
  await load();
  await expect(avatar).toHaveAttribute("data-frame", stillFrame);
  await page.clock.runFor(700);
  expect(await pixels()).toEqual(still);
});

for (const [gender, personal] of [
  ["boy", "hair"],
  ["girl", "kiss"],
]) {
  test(gender + " idles in sync, then gestures and stops as soon as an action starts", async ({ page }) => {
    const { save, nav, load } = await start(page, gender);
    save.loop.currentRegionId = "village_bellhollow";
    save.loop.worldState.has_sword = gender === "girl";
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await load();
    const panel = page.locator(".sprite-dock canvas");
    const actor = page.locator('[data-map-character="protagonist"]');
    const idle = gender === "girl" ? "armed" : "idle";
    const clock = page.locator(".world-clock");
    const initialTime = await clock.textContent();

    await page.clock.runFor(9_000);
    await expect(actor).toHaveAttribute("data-pose", idle);
    await nav.getByRole("button", { name: /Settings/ }).click();
    await nav.getByRole("button", { name: /World/ }).click();
    await page.clock.runFor(3_200);
    await expect(actor).toHaveAttribute("data-pose", personal);
    await expect(panel).toHaveAttribute("data-pose", personal);
    expect(
      await page.evaluate(
        () =>
          document.querySelector(".sprite-dock canvas").dataset.frame ===
          document.querySelector('[data-map-character="protagonist"]').dataset.frame,
      ),
    ).toBe(true);
    await page.clock.runFor(2_500);
    await expect(actor).toHaveAttribute("data-pose", idle);
    await page.clock.runFor(17_500);
    await expect(actor).toHaveAttribute("data-pose", "frustrated");
    await expect(clock).toHaveText(initialTime);
    await page
      .locator("#world-action-act_explore_village_bellhollow")
      .getByRole("button", { name: /Explore/ })
      .click();
    await expect(actor).toHaveAttribute("data-pose", "walk");
    await expect(panel).toHaveAttribute("data-pose", "walk");
    await expect(actor.locator('[data-player-layer="weapon"]')).toHaveCount(0);
  });
}

test("blade appearance survives a reload without granting equipment or overriding practice", async ({ page }) => {
  const { save, nav, load } = await start(page);
  const picker = page.getByRole("region", { name: "Blade appearance" });
  await expect(picker).toHaveCount(0);
  save.loop.currentRegionId = "amulet_hollow";
  save.flags.known_old_campsite_sword = true;
  save.loop.worldState.has_sword = true;
  delete save.settings.bladeStyle; // a pre-appearance save
  save.settings.textScale = 1.3;
  await load(/Settings/);
  await expect(picker.getByRole("button", { pressed: true })).toHaveText(/Scavenged sword/);
  await expect(picker.getByRole("button")).toHaveCount(6);
  const dark = picker.getByRole("button", { name: "Dark bastard sword" });
  await dark.click();
  await expect(dark).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  if (process.env.PLAYER_SCREENSHOT) await picker.screenshot({ path: process.env.PLAYER_SCREENSHOT });
  await page.reload();
  await nav.getByRole("button", { name: /Settings/ }).click();
  await expect(dark).toHaveAttribute("aria-pressed", "true");
  await nav.getByRole("button", { name: /World/ }).click();
  const weapon = page.locator('[data-map-character="protagonist"] [data-player-layer="weapon"]');
  await expect(weapon).toHaveAttribute("data-variant", "6");
  save.settings.bladeStyle = "darkBastardSword";
  save.loop.worldState.has_sword = false;
  await load();
  await expect(weapon).toHaveCount(0);
  save.loop.currentRegionId = "village_bellhollow";
  await load();
  await page.locator("#world-action-act_practice_watch_swordplay").getByRole("button").first().click();
  await expect(weapon).toHaveAttribute("data-variant", "1");
});

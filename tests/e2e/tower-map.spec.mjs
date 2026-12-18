import { test, expect } from "@playwright/test";
import { join } from "node:path";
import { dismissDialogue, start } from "./player-fixture.mjs";

async function preview(locator, filename) {
  if (!process.env.TOWER_SCREENSHOT_DIR) return;
  await locator.screenshot({ path: join(process.env.TOWER_SCREENSHOT_DIR, filename), animations: "disabled" });
}

test("tower art follows discovery and the normal route to the gate", async ({ page }) => {
  const { save, nav, load } = await start(page);
  save.loop.currentRegionId = "forest_path";
  save.loop.worldState.path_open = true;
  await load(/Routes/);
  const routes = page.getByRole("region", { name: "World route map" });
  await expect(routes.locator('[data-overview-cover="wizard_tower_outer"]')).toHaveCount(1);

  save.flags.map_known_wizard_tower_outer = true;
  save.persistent.journal.topics.push("topic_wizard_trail");
  await load(/Routes/);
  await expect(routes.locator('[data-overview-cover="wizard_tower_outer"]')).toHaveCount(0);
  await page.getByLabel("Known destinations").selectOption("wizard_tower_outer");
  await page.getByRole("button", { name: /^Travel ·/ }).click();
  await expect(page.locator(".sprite-dock canvas")).toHaveAttribute("data-pose", "walk");
  await page.clock.runFor(46_000);
  await dismissDialogue(page);
  await nav.getByRole("button", { name: /World/ }).click();
  const base = page.getByRole("region", { name: "Tower base map" });
  await expect(base.locator('[data-map-art="tower-base"]')).toBeVisible();
  await expect(base.locator('[data-map-layer="outer-glyphs"]')).toHaveAttribute("data-glow", "active");
  await expect(base.locator('[data-map-character="protagonist"] [data-player-layer="head"]')).toHaveAttribute("href", /player\/kestrel/);
  await expect(page.getByRole("button", { name: "Ritual chamber" })).toHaveCount(0);
  await preview(base, "tower-base.png");
  await page.getByRole("button", { name: "Grounds", exact: true }).click();
  await expect(page.getByRole("button", { name: "Select Lower slope on map" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Select Glyph seam on map" })).toHaveCount(0);
  await page.getByRole("button", { name: "Gate", exact: true }).click();
  await expect(base.locator('[data-map-layer="outer-glyphs"]')).toHaveAttribute("data-glow", "active");

  save.loop.currentRegionId = "wizard_tower_outer";
  save.flags.map_known_wizard_tower_inner = true;
  await load(/Routes/);
  await page.getByLabel("Known destinations").selectOption("wizard_tower_inner");
  await expect(page.getByText(/The tower gate is warded by a glyph lock/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Travel ·/ })).toHaveCount(0);

  save.loop.worldState.gate_open = true;
  await load();
  await expect(base.locator('[data-map-layer="outer-glyphs"]')).toHaveAttribute("data-glow", "dim");
  await expect(page.getByText("The glyphs have dimmed. The gate is unsealed.")).toBeVisible();
  await nav.getByRole("button", { name: /Routes/ }).click();
  await page.getByLabel("Known destinations").selectOption("wizard_tower_inner");
  await expect(page.getByText("An octagonal stone chamber beyond the tower gate.")).toBeVisible();
  await page.getByRole("button", { name: /^Travel ·/ }).click();
  await page.clock.runFor(8_000);
  await dismissDialogue(page);
  await nav.getByRole("button", { name: /World/ }).click();
  await expect(page.getByRole("region", { name: "Ritual chamber map" })).toBeVisible();

  // Enter for the first time after the lock closes during the trip inside.
  save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = 5 * 3600 - 1;
  await load(/Routes/);
  await page.getByLabel("Known destinations").selectOption("wizard_tower_inner");
  await page.getByRole("button", { name: /^Travel ·/ }).click();
  await page.clock.runFor(8_000);
  const dialogue = page.locator(".dialogue-box");
  await expect(dialogue).toBeVisible();
  const lines = [];
  for (let line = 0; line < 12 && await dialogue.isVisible(); line++) {
    lines.push(await dialogue.textContent());
    await dialogue.getByRole("button").first().click();
  }
  expect(lines.join("\n")).toContain("Dim blue strokes mark the floor.");
  expect(lines.join("\n")).not.toContain("Seven blue rings brighten");
  await nav.getByRole("button", { name: /World/ }).click();
  await expect(page.locator('[data-captive-state="still"]')).toHaveCount(1);
});

for (const [protagonist, friend, variant] of [["boy", "Wren", "girl"], ["girl", "Kestrel", "boy"]]) {
  test("the chamber depicts " + friend + " and follows the ritual state", async ({ page }) => {
    const { save, load } = await start(page, protagonist);
    save.loop.currentRegionId = "wizard_tower_inner";
    save.loop.worldState.gate_open = true;
    save.persistent.journal.topics.push("topic_ritual_anchor");
    delete save.loop.worldState.terminal_coupling; // Old saves default to unresolved.
    await load();

    const room = page.getByRole("region", { name: "Ritual chamber map" });
    const captive = room.locator("[data-captive-state]");
    const glyphs = room.locator('[data-map-layer="ritual-glyphs"]');
    await expect(room.locator('[data-map-character="vane"]')).toHaveAttribute("href", /vane-standing/);
    await expect(room.locator('[data-map-character="protagonist"]')).toHaveAttribute("data-character-variant", protagonist);
    await expect(room.locator('[data-map-character="protagonist"] [data-player-layer="head"]')).toHaveAttribute(
      "href", protagonist === "boy" ? /player\/kestrel/ : /player\/wren/,
    );
    await expect(captive).toHaveAttribute("data-captive-variant", variant);
    await expect(captive.locator("image")).toHaveAttribute("href", new RegExp(friend.toLowerCase() + "-prone"));
    await expect(captive).toHaveAttribute("data-captive-state", "struggling");
    await expect(page.getByText(friend + " strains against the amber bindings.", { exact: false })).toBeVisible();
    await expect(glyphs).toHaveAttribute("data-glow", "active");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(captive.locator(".tower-captive-struggle")).toHaveCSS("animation-duration", "0.32s");
    await preview(room, "tower-ritual-" + friend.toLowerCase() + ".png");

    const timeBeforeStudy = await page.locator(".world-clock").textContent();
    await page.getByRole("button", { name: "Vane’s study", exact: true }).click();
    const study = page.getByRole("region", { name: "Vane’s study map" });
    await expect(study.locator('[data-map-art="vane-study"]')).toBeVisible();
    const screening = page.getByRole("link", { name: "Read the candidate screening record", exact: true });
    await screening.click();
    await expect(page.locator("#world-action-act_read_candidate_screening")).toBeFocused();
    await expect(page.getByRole("link", { name: "Read Vane's authorization", exact: true })).toHaveCount(0);
    await expect(page.locator(".world-clock")).toHaveText(timeBeforeStudy);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (protagonist === "boy") await preview(study, "tower-study.png");
    await page.getByRole("button", { name: "Ritual chamber", exact: true }).click();

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(glyphs).toHaveCSS("animation-name", "none");
    await expect(captive.locator(".tower-captive-struggle")).toHaveCSS("animation-name", "none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    save.settings.reduceMotion = true;
    save.loop.worldState.ward_released = true;
    await load();
    await expect(glyphs).toHaveAttribute("data-glow", "active");
    await expect(room.locator('[data-map-layer="vane-ward"]')).toHaveAttribute("data-glow", "off");
    await expect(captive.locator(".tower-captive-struggle")).toHaveCSS("animation-name", "none");

    save.loop.worldState.terminal_coupling = "coupled";
    save.loop.resolvedBoundaries.push("evt_terminal_coupling_deadline");
    await load();
    await expect(captive).toHaveAttribute("data-captive-state", "still");
    await expect(captive.locator("image")).toHaveCSS("animation-name", "none");
    await expect(glyphs).toHaveAttribute("data-glow", "dim");

    save.loop.worldState.terminal_coupling = "prevented";
    save.loop.doomClock.profileId = "catastrophe_corrected";
    save.loop.doomClock.totalDurationSec = 120 * 3600;
    save.loop.resolvedBoundaries = [];
    await load();
    await expect(captive).toHaveCount(0);
    await expect(glyphs).toHaveAttribute("data-glow", "off");
  });
}

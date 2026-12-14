import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

async function dismissDialogue(page) {
  for (let i = 0; i < 12 && await page.locator(".dialogue-box").isVisible(); i++) {
    await page.locator(".dialogue-box").getByRole("button").first().click();
  }
}

async function readExport(page) {
  await page.getByRole("navigation", { name: "Game screens" })
    .getByRole("button", { name: /Settings/ }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const savedFile = await (await pending).path();
  if (!savedFile) throw new Error("No exported save file");
  return JSON.parse(Buffer.from(readFileSync(savedFile, "utf8"), "base64").toString("utf8"));
}

for (const [name, expected, hours] of [
  ["Standard", "standard", 48],
  ["Short clock (experimental)", "shortClock", 12],
]) {
  test(`fresh ${name} pacing sets the clock and survives reload`, async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 720 });
    await page.goto("/");
    const chooser = page.getByRole("group", { name: "Loop pacing" });
    await expect(chooser.getByRole("radio", { name: "Standard", exact: true })).toBeChecked();
    const pick = chooser.getByRole("radio", { name, exact: true });
    await pick.check();
    await expect(pick).toBeChecked();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("button", { name: "A girl", exact: true }).click();
    await dismissDialogue(page);
    await expect(page.locator(".world-clock")).toHaveText("Before noon");
    await expect(page.locator(".catastrophe-forecast")).toHaveCount(0);
    const save = await readExport(page);
    expect(save.meta.pacingPreset).toBe(expected);
    expect(save.loop.doomClock.totalDurationSec).toBe(hours * 3600);
    await page.reload();
    await dismissDialogue(page);
    await expect(page.getByRole("group", { name: "Loop pacing" })).toHaveCount(0);
    expect((await readExport(page)).meta.pacingPreset).toBe(expected);
  });
}

test("the short rescue threshold stays unobserved during work away from the tower", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("radio", { name: "Short clock (experimental)", exact: true }).check();
  await page.getByRole("button", { name: "A boy", exact: true }).click();
  await dismissDialogue(page);
  const save = await readExport(page);
  const known = ["topic_ritual_anchor", "evidence_living_anchor"];
  save.flags = { ...save.flags, wore_amulet_once: true, ritual_layout_memorized: true, bandit_wall_cleared: true };
  save.loop.currentRegionId = "village_bellhollow";
  save.loop.loopNumber = 2;
  save.loop.inLoopClockSec = 17999;
  save.loop.doomClock.elapsedSec = 17999;
  save.loop.pendingDialogue = null;
  save.persistent.journal.topics.push(...known);
  const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
  await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
  await page.getByRole("button", { name: "Import save", exact: true }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /World/ }).click();
  const rescueForecast = page.locator(".rescue-status");
  const approximate = "The terminal lock comes late in the afternoon.";
  await expect(rescueForecast).toContainText(approximate);
  await expect(page.locator(".world-clock")).toHaveText("Day 1 · 16:59");
  await page.getByRole("button", { name: /^Mingle/ }).click();
  await page.clock.runFor(4000);
  await expect(page.locator(".world-clock")).toHaveText(/Day 1 · 17:0[1-9]/);
  await expect(rescueForecast).toContainText(approximate);
  await expect(page.locator(".dialogue-box")).toHaveCount(0);
  await expect(page.getByText(/Terminal Coupling Deadline|rescue failed this loop/i)).toHaveCount(0);
  const after = await readExport(page);
  expect(after.loop.worldState.terminal_coupling).toBe("coupled");
  expect(after.loop.log.some(entry => /terminal coupling deadline/i.test(entry.text))).toBe(false);
});


async function importPacingSave(page, save) {
  await page.getByPlaceholder(/Paste an exported save here to import/).fill(
    Buffer.from(JSON.stringify(save), "utf8").toString("base64")
  );
  await page.getByRole("button", { name: "Import save", exact: true }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();
}

test("world end becomes a live countdown only after dying to it", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("radio", { name: "Short clock (experimental)", exact: true }).check();
  await page.getByRole("button", { name: "A boy", exact: true }).click();
  await dismissDialogue(page);
  const save = await readExport(page);
  save.flags.wore_amulet_once = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "village_bellhollow";
  save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = 12 * 3600 - 5;
  save.loop.worldState.terminal_coupling = "coupled";
  save.loop.resolvedBoundaries.push("evt_terminal_coupling_deadline");
  await importPacingSave(page, save);
  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /World/ }).click();
  await expect(page.locator(".catastrophe-forecast")).toHaveCount(0);
  await page.getByRole("button", { name: /^Mingle/ }).click();
  await page.clock.runFor(3000);
  await page.getByRole("button", { name: "Begin Loop 3" }).click();
  await dismissDialogue(page);
  await expect(page.locator(".catastrophe-forecast")).toContainText("World ends in 12h 0m");
  await expect(page.locator(".catastrophe-forecast")).toContainText("Day 2 · 00:00");
});

test("a retained rescue estimate stays rough until the exact clue is learned", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: "Short clock (experimental)", exact: true }).check();
  await page.getByRole("button", { name: "A girl", exact: true }).click();
  await dismissDialogue(page);
  const save = await readExport(page);
  save.flags.wore_amulet_once = true;
  save.loop.loopNumber = 2;
  save.persistent.journal.topics.push("knowledge_terminal_coupling_observed");
  await importPacingSave(page, save);
  const status = page.locator(".rescue-status");
  await expect(status).toContainText("between 4 and 6 hours");
  await expect(status).not.toContainText("17:00");
  await expect(status).not.toContainText("left");
  save.flags.deadline_terminal_exact_known = true;
  await importPacingSave(page, save);
  await expect(status).toContainText("5h 0m left");
  await expect(status).toContainText("17:00");
});

test("inkcap notebook link previews Routes without advancing time", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  await page.getByRole("button", { name: "A girl", exact: true }).click();
  await dismissDialogue(page);
  const save = await readExport(page);
  save.flags.wore_amulet_once = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "amulet_hollow";
  save.persistent.journal.topics.push("topic_sema_commission", "topic_silver_gill_inkcap");
  await importPacingSave(page, save);
  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Journal/ }).click();
  await page.getByRole("button", { name: "Notes", exact: true }).click();
  const note = page.locator(".journal-topic", { hasText: /the sheltered side of the fallen birch/i });
  await expect(note).toHaveCount(1);
  await expect(note).toContainText("cabinet key");
  await expect(note).not.toContainText("Learned this loop");
  const before = await page.locator(".world-clock").textContent();
  await note.getByRole("button", { name: "Show inkcap patch on Routes" }).click();
  await expect(page.getByText("Silver-gill inkcap patch", { exact: true })).toBeVisible();
  await expect(page.locator(".world-clock")).toHaveText(before);
  await page.getByRole("button", { name: "Read the inkcap note in Journal" }).click();
  await expect(note).toBeVisible();
});

test("task button keeps the timer separate from retained survey progress", async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  await page.getByRole("button", { name: "A girl", exact: true }).click();
  await dismissDialogue(page);
  const save = await readExport(page);
  save.flags.wore_amulet_once = true;
  save.flags.bandit_wall_cleared = true;
  save.flags.map_known_village_bellhollow = true;
  save.loop.currentRegionId = "village_bellhollow";
  save.loop.loopNumber = 2;
  await importPacingSave(page, save);
  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /World/ }).click();
  const action = page.locator("#world-action-act_explore_village_bellhollow").getByRole("button", { name: /^Explore/ });
  await action.click();
  await page.clock.runFor(2000);
  await expect(action).toHaveClass(/retained/);
  expect(await action.evaluate((button) => getComputedStyle(button).backgroundImage)).toContain("linear-gradient");
  expect(await action.evaluate((button) => parseFloat(button.style.getPropertyValue("--task-progress")))).toBeGreaterThan(0);
  await expect(action.locator("progress")).toHaveCount(0);
  const retained = action.getByRole("progressbar", { name: "Retained work progress" });
  await expect(retained).toBeVisible();
  await expect(action).toContainText("left");
  await expect(page.getByText(/permanently surveyed/).first()).toBeVisible();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByLabel("Current action progress")).toHaveCount(0);
  await expect(retained).toBeVisible();
  expect(await action.evaluate((button) => parseFloat(button.style.getPropertyValue("--task-progress")))).toBeGreaterThan(0);
});

test("the amulet binds at noon after the playable opening", async ({ page }) => {
  test.slow();
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: "A girl", exact: true }).click();
  await dismissDialogue(page);
  const clock = page.locator(".world-clock");
  await expect(clock).toHaveText("Before noon");
  // Place a fresh save just before the orchard raid. Use the normal tasks and
  // dialogue from that boundary through the first reset.
  const save = await readExport(page);
  save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = 45 * 60 - 1;
  await importPacingSave(page, save);
  await page.getByRole("navigation", { name: "Game screens" }).getByRole("button", { name: /World/ }).click();
  await page.locator("#world-action-act_walk_with_wren button").first().click();
  await page.clock.runFor(2_000);
  await expect(page.locator(".dialogue-box")).toBeVisible();
  await dismissDialogue(page);
  const follow = page.locator("#world-action-act_follow_bandits button").first();
  await expect(follow).toBeVisible();
  await follow.click();
  await page.clock.runFor(35_000);
  await dismissDialogue(page);

  await page.locator("#world-action-act_search_hollow button").first().click();
  await page.clock.runFor(12_000);
  await dismissDialogue(page);
  await expect(clock).toHaveText("Before noon");
  await page.locator("#world-action-act_wear_amulet button").first().click();
  await page.clock.runFor(4_000);
  await expect(page.locator(".dialogue-box")).toContainText("The clasp clicks shut");
  await expect(clock).toHaveText("Day 1 · 12:00");
  await dismissDialogue(page);
  await page.getByRole("button", { name: /Begin Loop 2/ }).click();
  await dismissDialogue(page);
  await expect(clock).toHaveText("Day 1 · 12:00");
});

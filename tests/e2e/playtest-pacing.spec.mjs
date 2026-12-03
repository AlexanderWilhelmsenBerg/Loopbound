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
    await expect(page.locator(".world-clock")).toHaveText("Day 1 · 00:00");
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
  const approximate = "The terminal lock comes early on the first day.";
  await expect(rescueForecast).toContainText(approximate);
  await expect(page.locator(".world-clock")).toHaveText("Day 1 · 04:59");
  await page.getByRole("button", { name: /^Mingle/ }).click();
  await page.clock.runFor(4000);
  await expect(page.locator(".world-clock")).toHaveText(/Day 1 · 05:0[1-9]/);
  await expect(rescueForecast).toContainText(approximate);
  await expect(page.locator(".dialogue-box")).toHaveCount(0);
  await expect(page.getByText(/Terminal Coupling Deadline|rescue failed this loop/i)).toHaveCount(0);
  const after = await readExport(page);
  expect(after.loop.worldState.terminal_coupling).toBe("coupled");
  expect(after.loop.log.some(entry => /terminal coupling deadline/i.test(entry.text))).toBe(false);
});

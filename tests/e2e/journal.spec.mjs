import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Journal guides a quest, remembers the clue, and compares the next loop", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 400, height: 780 });
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: "A girl", exact: true }).click();
  const dialogue = page.locator(".dialogue-box");
  const closeDialogue = async () => {
    for (let i = 0; i < 12 && await dialogue.isVisible(); i++) await dialogue.getByRole("button").first().click();
  };
  await closeDialogue();
  const screens = page.getByRole("navigation", { name: "Game screens" });
  const open = name => screens.getByRole("button", { name }).click();
  const journal = page.locator(".journal-view");
  const section = name => journal.getByRole("button", { name, exact: true }).click();
  await open(/Journal/);
  const main = journal.getByRole("region", { name: "Main quest" });
  await expect(main).toContainText("Walk with Kestrel");
  await expect(journal).not.toContainText("tower");
  await expect(main.locator(".journal-hint")).toContainText("Orchard Row");
  await section("Skills");
  await expect(journal.locator(".journal-skill")).toHaveCount(0);
  await expect(journal).not.toContainText("Magic Sense");
  await section("People");
  await expect(journal.getByRole("region", { name: "Kestrel" })).toContainText("My best friend");
  await expect(journal.getByRole("region", { name: "Orren Pike" })).toHaveCount(0);

  await open(/Settings/);
  const exportFile = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save", exact: true }).click();
  const path = await (await exportFile).path();
  if (!path) throw new Error("The initial save was not downloaded");
  const save = JSON.parse(Buffer.from(readFileSync(path, "utf8"), "base64").toString("utf8"));
  Object.assign(save.flags, { wore_amulet_once: true, bandit_wall_cleared: true, map_known_forest_path: true, map_known_village_bellhollow: true });
  Object.assign(save.loop, { currentRegionId: "village_bellhollow", loopNumber: 2, pendingDialogue: null });
  save.loop.worldState.path_open = true;
  save.settings.textScale = 1.3;
  await page.getByPlaceholder("Paste an exported save here to import…").fill(Buffer.from(JSON.stringify(save)).toString("base64"));
  await page.getByRole("button", { name: "Import save", exact: true }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();
  await open(/World/);
  const row = id => page.locator(`#world-action-${id}`);
  await row("act_inspect_pike_storm_bell").getByRole("button", { name: /Go up with Orren/ }).click();
  await page.clock.runFor(8500);
  await expect(dialogue).toBeVisible();
  await closeDialogue();

  await expect(page.getByRole("button", { name: "Group tasks" })).toHaveCount(0);
  await page.getByRole("link", { name: "Listen to market gossip" }).click();
  await expect(row("act_listen_gossip")).toBeFocused();

  await open(/Journal/);
  await expect(screens.locator(".tab-art")).toHaveCount(6);
  expect(await screens.locator(".tab-art").evaluateAll(icons => icons.every(icon => icon.complete && icon.naturalWidth === 32))).toBe(true);
  const side = journal.getByRole("region", { name: "Side quests" });
  const unread = screens.getByRole("button", { name: /Journal/ }).locator(".badge");
  await expect(unread).toBeVisible();
  const clockBefore = await page.locator(".world-clock").textContent();
  const bell = side.locator(".journal-quest").filter({ hasText: "Orren’s storm bell" });
  await bell.locator(".journal-quest-summary").click();
  await expect(bell).toContainText("Bellhollow · Here");
  await expect(bell.locator(".journal-hint")).toContainText("groove");
  await expect(bell.getByRole("heading", { name: "Items for this step" })).toBeVisible();
  await expect(bell.getByText("1 × Wood")).toBeVisible();
  await expect(bell.getByText("No items consumed.")).toBeVisible();
  await expect(bell.getByText("Look for loose wood as you search the Hollow.", { exact: false })).toBeVisible();
  await bell.locator(".journal-quest-story summary").click();
  await expect(bell.getByText("Where the storm bell catches", { exact: true })).toBeVisible();
  if (process.env.LOOPBOUND_JOURNAL_CAPTURE) await journal.screenshot({ path: process.env.LOOPBOUND_JOURNAL_CAPTURE });
  await bell.getByRole("button", { name: "Show action", exact: true }).click();
  await expect(row("act_fix_pike_rope_guide")).toBeFocused();
  await expect(page.locator(".world-clock")).toHaveText(clockBefore);
  await row("act_fix_pike_rope_guide").getByRole("button", { name: /^Do it — Turn the old guide/ }).click();
  await page.clock.runFor(16_500);
  await expect(dialogue).toBeVisible();
  await closeDialogue();

  await open(/Journal/);
  await section("People");
  const orren = journal.getByRole("region", { name: "Orren Pike" });
  await expect(orren).toContainText("Last spoke in Bellhollow · This loop");
  await orren.getByText("Where the storm bell catches", { exact: true }).click();
  await expect(orren).toContainText("crooked guide");
  await section("Notes");
  await expect(unread).toHaveCount(0);
  await journal.getByRole("searchbox", { name: "Search notes" }).fill("crooked guide");
  await expect(journal.locator(".journal-topic")).toHaveCount(1);
  await expect(journal.locator(".journal-topic")).toContainText("Where the storm bell catches");
  await section("Loops");
  await expect(journal.getByRole("region", { name: "This loop" })).toContainText("You and Orren got the storm bell ringing again.");
  await expect(journal.getByRole("region", { name: "This loop" })).toContainText("Where the storm bell catches");

  await page.getByRole("button", { name: "Voluntary reset", exact: true }).click();
  await page.getByRole("dialog", { name: "End this loop?" }).getByRole("button", { name: "End loop" }).click();
  await page.getByRole("button", { name: "Begin Loop 3", exact: true }).click();
  await closeDialogue();
  await open(/Journal/);
  await section("Quests");
  const next = journal.getByRole("region", { name: "Side quests" });
  await expect(next).toContainText("Refit the rope guide");
  const afterReset = await page.locator(".world-clock").textContent();
  await next.locator(".journal-quest-summary").filter({ hasText: "Orren’s storm bell" }).click();
  await next.getByRole("button", { name: "Show route", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Bellhollow" })).toBeFocused();
  await expect(page.locator(".world-clock")).toHaveText(afterReset);

  await open(/Journal/);
  await section("People");
  await journal.getByRole("searchbox", { name: "Find a person" }).fill("Orren");
  await expect(orren).toContainText("Last spoke in Bellhollow · Loop 2");
  await expect(journal.getByRole("region", { name: "Kestrel" })).toHaveCount(0);
  await orren.getByRole("button", { name: "Show last location" }).click();
  await expect(page.getByRole("heading", { name: "Bellhollow" })).toBeFocused();
  await expect(page.locator(".world-clock")).toHaveText(afterReset);
  await open(/Journal/);
  await section("Loops");
  await expect(journal.getByRole("region", { name: "This loop" })).toContainText("From Loop 2");
  const history = journal.locator(".journal-history");
  await history.getByText("Loop 2", { exact: true }).click();
  await expect(history.getByText("You and Orren got the storm bell ringing again.")).toBeVisible();
  await expect(history.getByText("Where the storm bell catches")).toBeVisible();
  for (const width of [320, 375, 414, 768]) {
    await page.setViewportSize({ width, height: 780 });
    for (const name of ["Quests", "Skills", "Notes", "People", "Loops"]) {
      await section(name);
      expect(await journal.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
});

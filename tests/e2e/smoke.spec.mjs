import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

async function closeDialogue(page) {
  for (let guard = 0; guard < 12; guard += 1) {
    const dialogue = page.locator(".dialogue-box");
    if ((await dialogue.count()) === 0 || !(await dialogue.isVisible())) return;
    const button = dialogue.getByRole("button").first();
    if ((await button.count()) === 0) return;
    await button.click();
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("boots, selects a character, and navigates the main screens", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "LOOPBOUND" })).toBeVisible();
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await expect(nav).toBeVisible();
  await expect(page.getByText("Time is waiting", { exact: false })).toBeVisible();
  await expect(nav.getByRole("button", { name: /Skills|Learning/ })).toHaveCount(0);
  await expect(page.getByText("Swordsmanship", { exact: true })).toHaveCount(0);
  await expect(page.locator(".world-clock")).toHaveText("Day 1 · 00:00");
  await expect(page.locator(".doom")).toHaveCount(0);

  await nav.getByRole("button", { name: /Routes/ }).click();
  await expect(page.getByRole("heading", { name: "Routes" })).toBeVisible();

  await nav.getByRole("button", { name: /Mastery/ }).click();
  await expect(page.getByRole("heading", { name: "Mastery" })).toBeVisible();

  await nav.getByRole("button", { name: /Journal/ }).click();
  await expect(page.getByRole("heading", { name: "Journal" })).toBeVisible();
});

test("Wipe save uses an in-game confirmation and Cancel keeps the character", async ({ page }) => {
  const nativeDialogs = [];
  page.on("dialog", async (dialog) => {
    nativeDialogs.push(dialog.type());
    await dialog.dismiss();
  });
  await page.getByRole("button", { name: "A boy", exact: true }).click();
  await closeDialogue(page);
  await page.getByRole("navigation", { name: "Game screens" }).getByRole("button", { name: /Settings/ }).click();

  const wipe = page.getByRole("button", { name: "Wipe save", exact: true });
  await wipe.click();
  const confirm = page.getByRole("dialog", { name: "Erase this save?" });
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(wipe).toBeFocused();
  await expect(page.getByRole("button", { name: "A boy", exact: true })).toHaveCount(0);

  await wipe.click();
  await confirm.getByRole("button", { name: "Erase save" }).click();
  await expect(page.getByRole("button", { name: "A boy", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "A boy", exact: true })).toBeVisible();
  expect(nativeDialogs).toEqual([]);
});

test("Content Studio renders resolved content and can apply a safe live edit", async ({ page }) => {
  await page.getByRole("button", { name: "A girl" }).click();
  await closeDialogue(page);

  // The Content Studio is a dev tool parked at the bottom of Settings, not a
  // seventh destination in the player's navigation bar.
  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByRole("button", { name: "Open Content Studio" }).click();

  await expect(page.getByRole("heading", { name: "Admin · Content Studio" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Diminishing-return simulator" })).toBeVisible();
  await expect(page.locator(".admin-view textarea")).not.toHaveValue("");

  await page.getByRole("button", { name: "Apply live" }).click();
  await expect(page.locator(".admin-status")).toContainText("Applied live");
});

// A method the player cannot take yet is normally invisible, which makes a
// placeholder for a later act indistinguishable from a missing feature. The
// opt-in (`lockedHint`) has to survive all the way to the screen, so drive it
// through the Content Studio rather than trusting the render by inspection.
test("shows a locked method that names what it needs, beside the ones you can take", async ({ page }) => {
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByRole("button", { name: "Open Content Studio" }).click();
  await page.getByPlaceholder("Filter ids or text…").fill("act_search_hedgerow");
  await page.getByRole("button", { name: "act_search_hedgerow", exact: true }).click();

  const editor = page.locator(".admin-view textarea");
  await expect(editor).toHaveValue(/"id"\s*:\s*"act_search_hedgerow"/);
  const action = JSON.parse(await editor.inputValue());
  action.methods.push({
    id: "m_locked_probe",
    label: "Slip through the gap",
    requirements: [{ type: "flag", flag: "skill_shadowstep_known", equals: true }],
    lockedHint: "a way of moving you have not been taught",
    primaryStat: "muscleMemory:stealth",
    animationCategory: "stealth",
    baseTimeCostSec: 60,
  });
  await editor.fill(JSON.stringify(action, null, 2));
  await page.getByRole("button", { name: "Apply live" }).click();
  await expect(page.locator(".admin-status")).toContainText("Applied live");

  await nav.getByRole("button", { name: /World/ }).click();
  const row = page.locator(".action-row", { hasText: "Search the hedgerow" });
  const available = row.getByRole("button", { name: /Search Selected · Available/i });
  await expect(available).toBeEnabled();
  await expect(available).toHaveAttribute("aria-pressed", "true");
  await expect(row.getByRole("button", { name: "Do it — Search", exact: true })).toBeEnabled();
  const locked = row.getByRole("group", { name: /Slip through the gap\. Unavailable/i });
  await expect(locked).toBeVisible();
  await locked.focus();
  await expect(locked).toBeFocused();
  await expect(locked).toContainText("Unavailable");
  await expect(locked).toContainText("Needs a way of moving you have not been taught");
});

test("completed Mastery remains truthful and readable at 400px with 1.3× text", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByLabel("Text size").selectOption("1.3");
  await expect(page.locator(".app")).toHaveCSS("font-size", "19.5px");

  // Make the exact endpoint tiny through the real editable-content path so a
  // shipped action reaches completion immediately without exposing the actual
  // production cap in player UI or coupling this test to its tuning value.
  await page.getByRole("button", { name: "Open Content Studio" }).click();
  await page.locator(".admin-browser select").selectOption("balance");
  const editor = page.locator(".admin-view textarea");
  await expect(editor).toHaveValue(/"mastery"\s*:/);
  const balance = JSON.parse(await editor.inputValue());
  balance.mastery.task.hardCapReps = 0.01;
  await editor.fill(JSON.stringify(balance, null, 2));
  await page.getByRole("button", { name: "Apply live" }).click();
  await expect(page.locator(".admin-status")).toContainText("Applied live");

  await nav.getByRole("button", { name: /World/ }).click();
  const row = page.locator(".action-row", { hasText: "Search the hedgerow" });
  await row.getByRole("button", { name: /Search/ }).click();
  await page.waitForTimeout(500);

  await nav.getByRole("button", { name: /Mastery/ }).click();
  const completedRow = page.locator(".mastery-row", { hasText: "Fully familiar" }).first();
  await expect(completedRow).toContainText("✓ Fully familiar");
  await expect(completedRow.locator(".val")).toBeVisible();
  await expect(completedRow).not.toContainText("0.01");

  const noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);
});


test("loop-end summary surfaces first Swordsmanship recognition after a fatal outcome", async ({ page }) => {
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  save.loop.ended = { cause: "death", headline: "The sentry cuts you down." };
  save.pendingSummary = {
    loopNumber: save.loop.loopNumber,
    cause: "death",
    headline: "The sentry cuts you down.",
    flavor: "The loop pulls you back.",
    inLoopDurationSec: 900,
    muscleMemory: { total: { __dec: "0" }, perAction: [] },
    aptitude: [],
    lore: [],
    journal: [],
    newLearning: [{
      title: "New learning",
      text: "Swordsmanship recognized — repeated practice is becoming broader transferable technique. It is separate from familiarity with one exact task.",
    }],
    nextLoopNumber: save.loop.loopNumber + 1,
  };

  const editedExport = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
  await page.getByPlaceholder("Paste an exported save here to import…").fill(editedExport);
  await page.getByRole("button", { name: "Import save" }).click();

  const summary = page.locator(".summary-box");
  await expect(summary.getByRole("heading", { name: "New learning recognized" })).toBeVisible();
  await expect(summary.getByText(/Swordsmanship recognized.*broader transferable technique/i)).toBeVisible();
  await expect(summary.getByText(/separate from familiarity with one exact task/i)).toBeVisible();
  await expect(summary.getByText(/teacher|curriculum|Bellhollow|ceiling/i)).toHaveCount(0);
});

test("recognized Swordsmanship becomes Learning and stays usable at 400px / 1.3x", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByLabel("Text size").selectOption("1.3");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));
  save.persistent.progress ??= {};
  save.persistent.progress["skill:swordsmanship:competence"] = 10;
  save.persistent.progress["skill:swordsmanship:known"] = 1;
  save.loop.worldState["skill:swordsmanship:gainThisLoop"] = 0.004;

  const editedExport = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
  await page.getByPlaceholder("Paste an exported save here to import…").fill(editedExport);
  await page.getByRole("button", { name: "Import save" }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();

  const learningTab = nav.getByRole("button", { name: /Learning/ });
  await expect(learningTab).toBeVisible();
  await learningTab.click();
  await expect(page.getByRole("heading", { name: "Learning" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Skills" })).toBeVisible();
  await expect(page.getByText("Swordsmanship", { exact: true })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Swordsmanship: Beginner → Intermediate" })).toHaveAttribute("value", "20");
  await expect(page.locator(".mastery-row").filter({ hasText: "Swordsmanship" })).toContainText("Beginner");
  await expect(page.locator(".mastery-row").filter({ hasText: "Swordsmanship" }).getByRole("progressbar")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Mastery / Familiarity" })).toBeVisible();
  await expect(page.getByText(/Serah|Bellhollow/i)).toHaveCount(0);

  // Use editable content only to make an already-visible synthetic method
  // performance-relevant. This proves the touch/keyboard explanation without
  // inventing a second production sword encounter.
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByRole("button", { name: "Open Content Studio" }).click();
  await page.getByPlaceholder("Filter ids or text…").fill("act_search_hedgerow");
  await page.getByRole("button", { name: "act_search_hedgerow", exact: true }).click();
  const editor = page.locator(".admin-view textarea");
  await expect(editor).toHaveValue(/"id"\s*:\s*"act_search_hedgerow"/);
  const action = JSON.parse(await editor.inputValue());
  action.methods[0].skillRelationship = { skillId: "swordsmanship", performance: "time" };
  await editor.fill(JSON.stringify(action, null, 2));
  await page.getByRole("button", { name: "Apply live" }).click();
  await expect(page.locator(".admin-status")).toContainText("Applied live");

  await nav.getByRole("button", { name: /World/ }).click();
  const row = page.locator(".action-row", { hasText: "Search the hedgerow" });
  const actionButton = row.getByRole("button", { name: /Search/ });
  await expect(actionButton.locator(".time-cost")).toBeVisible();
  const details = row.locator("details.progression-detail");
  const summary = details.locator("summary");
  await expect(summary).toHaveText("Why this time?");
  await summary.focus();
  await expect(summary).toBeFocused();
  await summary.press("Enter");
  await expect(details).toHaveAttribute("open", "");
  await expect(details).toContainText("Resulting speed");
  await expect(details).toContainText("Swordsmanship 1.10×");

  const noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);
});


test("Slice 6 teacher chain is truthful and accessible at 400px / 1.3x", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByLabel("Text size").selectOption("1.3");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  const importSave = async () => {
    await nav.getByRole("button", { name: /Settings/ }).click();
    const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
    await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
    await page.getByRole("button", { name: "Import save" }).click();
    await expect(page.getByText("Save imported.")).toBeVisible();
  };

  save.persistent.progress ??= {};
  save.flags ??= {};
  save.loop.worldState ??= {};
  save.persistent.progress["skill:swordsmanship:competence"] = 25;
  save.persistent.progress["skill:swordsmanship:known"] = 1;
  save.persistent.progress["skill:swordsmanship:ceiling"] = 30;
  save.loop.currentRegionId = "village_bellhollow";
  delete save.flags.serah_swordsmanship_source_known;
  delete save.loop.worldState.serah_swordsmanship_demo_complete;

  await importSave();
  await nav.getByRole("button", { name: /World/ }).click();
  await expect(page.getByText(/Show Serah your sword form|Learn measure and recovery from Serah/)).toHaveCount(0);

  // After the legitimate source reveal, the demonstration is named plainly and
  // remains a normal text-labelled button rather than a color-only affordance.
  save.persistent.progress["skill:swordsmanship:ceiling"] = 25;
  save.flags.serah_swordsmanship_source_known = true;
  delete save.loop.worldState.serah_swordsmanship_demo_complete;
  await importSave();
  await nav.getByRole("button", { name: /World/ }).click();

  const demoRow = page.locator(".action-row", { hasText: "Show Serah your sword form" });
  await expect(demoRow).toBeVisible();
  await expect(demoRow).toContainText(
    "Let Serah watch the self-taught form that has stopped teaching you anything new."
  );
  const demoButton = demoRow.getByRole("button", { name: /Demonstrate your form/ });
  await demoButton.focus();
  await expect(demoButton).toBeFocused();

  // Pointer activation remains available on the demonstration control. Importing
  // the next fixture replaces the in-flight task so this layout/accessibility test
  // does not need to wait through the authored 300 in-loop seconds.
  await demoButton.click();

  // The lesson is only offered after this loop's demonstration. Its real 1800s
  // timing and completion feedback are covered by engine/content tests; here we
  // keep the browser lane focused on truthful pre-commit copy and input access.
  save.loop.worldState.serah_swordsmanship_demo_complete = true;
  await importSave();
  await nav.getByRole("button", { name: /World/ }).click();
  const lessonRow = page.locator(".action-row", { hasText: "Learn measure and recovery from Serah" });
  await expect(lessonRow).toContainText(
    "Take her correction back to the drill and practice recovering your balance before the next exchange."
  );
  const lessonButton = lessonRow.getByRole("button", { name: /Learn measure and recovery/ });
  await lessonButton.focus();
  await expect(lessonButton).toBeFocused();
  await lessonButton.press("Enter");

  const noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);
});


test("Slice 7 sentry Methods obey discovery, capability, keyboard and narrow-screen boundaries", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByLabel("Text size").selectOption("1.3");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  save.flags ??= {};
  save.persistent.journal ??= { topics: [] };
  save.persistent.journal.topics ??= [];
  save.loop.worldState ??= {};
  save.flags.wore_amulet_once = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "amulet_hollow";
  save.loop.activeTask = null;
  save.loop.ended = null;
  delete save.loop.worldState.sentry_down;
  delete save.loop.worldState.has_sword;

  const importSave = async () => {
    await nav.getByRole("button", { name: /Settings/ }).click();
    const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
    await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
    await page.getByRole("button", { name: "Import save" }).click();
    await expect(page.getByText("Save imported.")).toBeVisible();
    await nav.getByRole("button", { name: /World/ }).click();
  };

  // Broader patrol knowledge and the movement capability still do not make the
  // exact sentry route conceivable.
  save.persistent.journal.topics = ["topic_bandit_movements"];
  save.flags.skill_shadowstep_known = true;
  await importSave();
  const sentry = page.locator(".action-row", { hasText: "Deal with the bandit sentry" });
  await expect(sentry).toBeVisible();
  await expect(sentry.getByText("Slip past him", { exact: true })).toHaveCount(0);
  await expect(sentry.getByText(/a way of moving you have not been taught/i)).toHaveCount(0);
  await expect(page.getByText(/skill_shadowstep_known|Shadowstep/i)).toHaveCount(0);

  // Exact observation reveals the approach, but not the capability to execute it.
  save.persistent.journal.topics = ["topic_bandit_movements", "poi_hollow_west_watch"];
  delete save.flags.skill_shadowstep_known;
  await importSave();
  const unavailable = page.getByRole("group", {
    name: /Slip past him\. Unavailable\. Needs a way of moving you have not been taught/i,
  });
  await expect(unavailable).toBeVisible();
  await unavailable.focus();
  await expect(unavailable).toBeFocused();
  await expect(unavailable).toContainText("Unavailable");
  await expect(unavailable).toContainText("Needs a way of moving you have not been taught");
  await expect(page.getByText(/skill_shadowstep_known|Shadowstep/i)).toHaveCount(0);

  // Capability-first plus later observation is immediately available. Give the
  // player a sword as well so the contextual multi-Method chooser is exercised.
  save.flags.skill_shadowstep_known = true;
  save.loop.worldState.has_sword = true;
  await importSave();
  const choice = page.getByRole("button", { name: /Slip past him.*Available/i });
  await expect(choice).toBeVisible();
  await choice.focus();
  await expect(choice).toBeFocused();
  await choice.press("Enter");
  await expect(choice).toHaveAttribute("aria-pressed", "true");

  const execute = page.getByRole("button", { name: "Do it — Slip past him" });
  await expect(execute).toBeEnabled();
  const choiceBox = await choice.boundingBox();
  const executeBox = await execute.boundingBox();
  expect(choiceBox?.height ?? 0).toBeGreaterThanOrEqual(44);
  expect(executeBox?.height ?? 0).toBeGreaterThanOrEqual(44);

  const why = page.locator(".method-execute details.progression-detail");
  const whySummary = why.locator("summary");
  await whySummary.focus();
  await expect(whySummary).toBeFocused();
  await whySummary.press("Enter");
  await expect(why).toHaveAttribute("open", "");
  await expect(why).toContainText(/Exact familiarity/);

  const noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);

  await execute.click();
  await expect(page.getByText("Approach: Slip past him", { exact: true })).toBeVisible();
  const running = page.locator(".method-execute-button");
  await expect(running.getByLabel("Current action progress")).toBeVisible();
  const sword = page.getByRole("button", { name: /Swordplay.*Available/i });
  await sword.click();
  await expect(sword).toHaveAttribute("aria-pressed", "true");
  await expect(running).toContainText("Slip past him");
  await expect(running.getByLabel("Current action progress")).toBeVisible();
  await expect(page.getByText(/skill_shadowstep_known|Shadowstep/i)).toHaveCount(0);
});

test("Slice 7 quiet footwork is a separate Bellhollow lesson, not a Learning Method track", async ({ page }) => {
  await page.getByRole("button", { name: "A girl" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));
  save.flags ??= {};
  save.flags.wore_amulet_once = true;
  delete save.flags.skill_shadowstep_known;
  save.loop.currentRegionId = "village_bellhollow";
  save.loop.activeTask = null;
  save.loop.ended = null;

  const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
  await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
  await page.getByRole("button", { name: "Import save" }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();

  await nav.getByRole("button", { name: /World/ }).click();
  const lesson = page.locator(".action-row", { hasText: "Learn quiet footwork from Serah" });
  await expect(lesson).toBeVisible();
  await expect(lesson).toContainText(/controlled foot placement, balance, and weight transfer/i);
  const button = lesson.getByRole("button", { name: /Learn quiet footwork/ });
  await expect(button).toContainText("15m");
  await button.click();
  await expect(page.getByText("Approach: Learn quiet footwork", { exact: true })).toBeVisible();

  await nav.getByRole("button", { name: /Mastery|Learning/ }).click();
  const learningView = page.locator("main .view").filter({
    has: page.getByRole("heading", { name: /Mastery|Learning/ }),
  });
  await expect(learningView).toBeVisible();
  await expect(learningView.getByText(/Methods|Slip past him|quiet footwork/i)).toHaveCount(0);
});

test("Slice 8 Health disclosure and recovery stay usable at 400px / 1.3x", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByLabel("Text size").selectOption("1.3");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  save.flags ??= {};
  save.loop.worldState ??= {};
  save.flags.wore_amulet_once = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "amulet_hollow";
  save.loop.activeTask = null;
  save.loop.ended = null;
  save.loop.health = 63.5;
  save.loop.healthDisclosed = false;
  save.loop.worldState.has_sword = true;
  delete save.loop.worldState.sentry_down;

  const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
  await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
  await page.getByRole("button", { name: "Import save" }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();

  await nav.getByRole("button", { name: /World/ }).click();

  const status = page.locator(".health-status");
  await expect(status).toContainText("63.5/100 Health");
  await expect(status).toContainText("Injured");
  await expect(status.getByRole("progressbar")).toHaveAttribute(
    "aria-label",
    /Health: 63\.5 of 100, Injured/,
  );

  const sentry = page.locator(".action-row", { hasText: "Deal with the bandit sentry" });
  await expect(sentry.getByText("⚠ Health risk", { exact: true })).toBeVisible();
  await expect(sentry).not.toContainText("95");
  await expect(sentry).not.toContainText(/expected damage|damage per hour|Safe/i);

  const rest = page.locator(".action-row", { hasText: "Rest and tend yourself" });
  await expect(rest).toBeVisible();
  await expect(rest).toContainText("30m");
  await expect(rest).toContainText("Restores +20 Health · to 83.5/100");
  const restButton = rest.getByRole("button", { name: /Rest and tend yourself/ }).first();
  await restButton.focus();
  await expect(restButton).toBeFocused();
  const restBox = await restButton.boundingBox();
  expect(restBox?.height ?? 0).toBeGreaterThanOrEqual(44);

  await nav.getByRole("button", { name: /Routes/ }).click();
  await expect(page.locator(".health-status")).toContainText("63.5/100 Health");

  const noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);
});

test("Slice 8 onFirstLoss danger stays hidden until damage is actually lived", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  save.flags ??= {};
  save.loop.worldState ??= {};
  save.persistent.journal ??= { topics: [] };
  save.persistent.journal.topics ??= [];
  save.flags.wore_amulet_once = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "amulet_hollow";
  save.loop.activeTask = null;
  save.loop.ended = null;
  save.loop.health = 100;
  save.loop.healthDisclosed = false;
  save.loop.worldState.has_sword = true;
  delete save.loop.worldState.sentry_down;
  save.persistent.journal.topics = save.persistent.journal.topics.filter(
    (id) => id !== "poi_hollow_west_watch",
  );

  const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
  await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
  await page.getByRole("button", { name: "Import save" }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();

  await page.getByRole("button", { name: "Open Content Studio" }).click();
  await page.getByPlaceholder("Filter ids or text…").fill("act_fight_bandit_sentry");
  await page.getByRole("button", { name: "act_fight_bandit_sentry", exact: true }).click();
  const editor = page.locator(".admin-view textarea");
  await expect(editor).toHaveValue(/"id"\s*:\s*"act_fight_bandit_sentry"/);
  await expect(editor).toHaveValue(/"id"\s*:\s*"method_sword"/);
  const action = JSON.parse(await editor.inputValue());
  const sword = action.methods.find((method) => method.id === "method_sword");
  expect(sword).toBeTruthy();
  sword.danger.disclosure = "onFirstLoss";
  await editor.fill(JSON.stringify(action, null, 2));
  await page.getByRole("button", { name: "Apply live" }).click();
  await expect(page.locator(".admin-status")).toContainText("Applied live");

  await nav.getByRole("button", { name: /World/ }).click();
  const sentry = page.locator(".action-row", { hasText: "Deal with the bandit sentry" });
  await expect(sentry).toBeVisible();
  await expect(page.locator(".health-status")).toHaveCount(0);
  await expect(sentry.getByText("⚠ Health risk", { exact: true })).toHaveCount(0);
  await expect(sentry.getByText("Slip past him", { exact: true })).toHaveCount(0);

  const swordButton = sentry.getByRole("button", { name: /Swordplay/ }).first();
  await swordButton.focus();
  await expect(swordButton).toBeFocused();
  await swordButton.press("Enter");

  await expect(page.locator(".health-status")).toBeVisible();
  await expect(page.locator(".health-status")).toContainText(/Health/);
  await expect(page.locator(".health-alert")).toContainText("Taking damage");
  const announcement = page.locator(".health-announcement");
  await expect(announcement).toHaveText("Health lost. You are Injured.");
  const firstAnnouncement = await announcement.textContent();
  await page.waitForTimeout(250);
  await expect(announcement).toHaveText(firstAnnouncement ?? "");
  const current = await page.locator(".health-status strong").innerText();
  expect(current).not.toContain("100/100");

  const noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);
});

test("Slice 8 announces Critical and deliberate recovery without per-tick spam", async ({ page }) => {
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const baseSave = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  baseSave.flags ??= {};
  baseSave.loop.worldState ??= {};
  baseSave.flags.wore_amulet_once = true;
  baseSave.loop.loopNumber = 2;
  baseSave.loop.currentRegionId = "amulet_hollow";
  baseSave.loop.activeTask = null;
  baseSave.loop.ended = null;
  baseSave.loop.health = 25.1;
  baseSave.loop.healthDisclosed = true;
  baseSave.loop.worldState.has_sword = true;
  delete baseSave.loop.worldState.sentry_down;

  let encoded = Buffer.from(JSON.stringify(baseSave), "utf8").toString("base64");
  await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
  await page.getByRole("button", { name: "Import save" }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();

  await nav.getByRole("button", { name: /World/ }).click();
  await expect(page.locator(".health-status")).toContainText("Injured");
  const sentry = page.locator(".action-row", { hasText: "Deal with the bandit sentry" });
  await sentry.getByRole("button", { name: /Swordplay/ }).first().press("Enter");

  const announcement = page.locator(".health-announcement");
  await expect(announcement).toHaveText("Health is Critical.");
  await expect(page.locator(".health-status")).toContainText("Critical");
  const criticalAnnouncement = await announcement.textContent();
  await page.waitForTimeout(250);
  await expect(announcement).toHaveText(criticalAnnouncement ?? "");

  await nav.getByRole("button", { name: /Settings/ }).click();
  const recoverySave = structuredClone(baseSave);
  recoverySave.loop.activeTask = null;
  recoverySave.loop.ended = null;
  recoverySave.loop.health = 78;
  recoverySave.loop.healthDisclosed = true;
  encoded = Buffer.from(JSON.stringify(recoverySave), "utf8").toString("base64");
  await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
  await page.getByRole("button", { name: "Import save" }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();

  await page.getByRole("button", { name: "Open Content Studio" }).click();
  await page.getByPlaceholder("Filter ids or text…").fill("act_rest_tend_self");
  await page.getByRole("button", { name: "act_rest_tend_self", exact: true }).click();
  const editor = page.locator(".admin-view textarea");
  await expect(editor).toHaveValue(/"id"\s*:\s*"act_rest_tend_self"/);
  const restAction = JSON.parse(await editor.inputValue());
  const restMethod = restAction.methods.find((method) => method.id === "method_rest_tend");
  expect(restMethod).toBeTruthy();
  restMethod.baseTimeCostSec = 1;
  await editor.fill(JSON.stringify(restAction, null, 2));
  await page.getByRole("button", { name: "Apply live" }).click();
  await expect(page.locator(".admin-status")).toContainText("Applied live");

  await nav.getByRole("button", { name: /World/ }).click();
  const rest = page.locator(".action-row", { hasText: "Rest and tend yourself" });
  await rest.getByRole("button", { name: /Rest and tend yourself/ }).first().press("Enter");

  await expect(announcement).toHaveText("Health recovered to 98.0 of 100. Injured.");
  await expect(page.locator(".health-status strong")).toContainText("98.0/100 Health");
});

test("Slice 8 fatal summary takes accessible focus and continues by keyboard", async ({ page }) => {
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  save.flags ??= {};
  save.loop.worldState ??= {};
  save.flags.wore_amulet_once = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "amulet_hollow";
  save.loop.activeTask = null;
  save.loop.ended = null;
  save.loop.health = 0.2;
  save.loop.healthDisclosed = true;
  save.loop.worldState.has_sword = true;
  delete save.loop.worldState.sentry_down;

  const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
  await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
  await page.getByRole("button", { name: "Import save" }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();

  await nav.getByRole("button", { name: /World/ }).click();
  const sentry = page.locator(".action-row", { hasText: "Deal with the bandit sentry" });
  const swordButton = sentry.getByRole("button", { name: /Swordplay/ }).first();
  await swordButton.focus();
  await swordButton.press("Enter");

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const interruption = dialog.getByRole("alert");
  await expect(interruption).toBeFocused();
  await expect(interruption).toContainText("Attempt ended before completion");
  await expect(interruption).toContainText("Deal with the bandit sentry");
  await expect(interruption).toContainText("Swordplay");
  await expect(interruption).toContainText("No completion reward fired");
  await expect(dialog.locator(".summary-section h4").first()).toHaveText(
    "Attempt ended before completion",
  );

  await expect(page.locator(".topbar")).toHaveAttribute("inert", "");
  await expect(page.locator("main.main")).toHaveAttribute("inert", "");
  await expect(nav).toHaveAttribute("inert", "");

  const beginNextLoop = dialog.getByRole("button", { name: "Begin Loop 3" });
  await page.keyboard.press("Tab");
  await expect(beginNextLoop).toBeFocused();
  await page.keyboard.press("Tab");
  const breakdown = dialog.getByText("Full loop breakdown", { exact: true });
  await expect(breakdown).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("heading", { name: "Experience retained" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(beginNextLoop).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".loopnum")).toHaveText("Loop 3");
  await expect(page.locator(".health-status")).toHaveCount(0);
});



test("Slice 9 Survival HUD, supplies and manual use stay usable at 400px / 1.3x", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  // Fresh play leaks no future need placeholder in visual or accessibility output.
  await expect(page.locator(".need-status")).toHaveCount(0);
  await expect(page.getByText(/Hydration|Satiety/, { exact: true })).toHaveCount(0);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByLabel("Text size").selectOption("1.3");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  save.flags ??= {};
  save.flags.wore_amulet_once = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "amulet_hollow";
  save.loop.activeTask = null;
  save.loop.ended = null;
  save.loop.health = 63.5;
  save.loop.healthDisclosed = true;
  save.loop.hydration = 63.5;
  save.loop.satiety = 50;
  save.loop.hydrationDisclosed = true;
  save.loop.satietyDisclosed = true;
  save.loop.resources ??= {};
  save.loop.resources.water_portion = 2;
  save.loop.resources.food_ration = 1;

  const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
  await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
  await page.getByRole("button", { name: "Import save" }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();

  await nav.getByRole("button", { name: /World/ }).click();

  await expect(page.locator(".health-status")).toContainText("63.5/100 Health");
  const hydration = page.getByRole("progressbar", { name: /Hydration: 63\.5 of 100, Thirsty/ });
  const satiety = page.getByRole("progressbar", { name: /Satiety: 50\.0 of 100, Hungry/ });
  await expect(hydration).toBeVisible();
  await expect(satiety).toBeVisible();

  const supplies = page.getByLabel("Carried supplies");
  await expect(supplies).toContainText("Water ×2");
  await expect(supplies).toContainText("Rations ×1");
  await expect(supplies).toContainText("+40 Hydration");
  await expect(supplies).toContainText("+35 Satiety");

  // Survival stock has exactly one quantity surface: it is not duplicated in the top bar.
  await expect(page.locator(".topbar")).not.toContainText("Water");
  await expect(page.locator(".topbar")).not.toContainText("Rations");

  const drink = supplies.getByRole("button", { name: "Drink" });
  const eat = supplies.getByRole("button", { name: "Eat" });
  await expect(drink).toBeVisible();
  await expect(eat).toBeVisible();
  expect((await drink.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  expect((await eat.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);

  const rest = page.locator(".action-row", { hasText: "Rest and tend yourself" });
  await expect(rest).toContainText("30m");
  await expect(rest).toContainText("Light supply use while time passes");
  const restButton = rest.getByRole("button", { name: /Rest and tend yourself/ }).first();
  expect((await restButton.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);

  const announcement = page.locator(".survival-announcement");
  const before = await announcement.textContent();
  await page.waitForTimeout(250);
  await expect(announcement).toHaveText(before ?? "");

  await drink.focus();
  await expect(drink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("progressbar", { name: /Hydration: 100 of 100, Hydrated/ })).toBeVisible();
  await expect(supplies).toContainText("Water ×1");

  await eat.focus();
  await expect(eat).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("progressbar", { name: /Satiety: 85\.0 of 100, Fed/ })).toBeVisible();
  await expect(supplies).not.toContainText("Rations ×1");

  const noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);
});


test("Slice 9 discloses Health then Hydration then Satiety through legitimate production choices", async ({ page }) => {
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);
  const nav = page.getByRole("navigation", { name: "Game screens" });

  await nav.getByRole("button", { name: /Settings/ }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  save.flags ??= {};
  save.flags.wore_amulet_once = true;
  save.flags.school_evocation_known = true;
  save.flags.first_sentry_win = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "amulet_hollow";
  save.loop.activeTask = null;
  save.loop.ended = null;
  save.loop.worldState ??= {};
  delete save.loop.worldState.sentry_down;
  delete save.loop.worldState.has_sword;
  // This veteran already surveyed the Hollow in an earlier loop. The old
  // three-sweep cap made a 999-sweep fixture hide Explore; without that cap,
  // an unfinished survey legitimately projects Survival needs before this test's
  // intended Cold Spring -> sentry disclosure sequence.
  save.loop.sweepsThisLoop = {};
  save.persistent.progress ??= {};
  save.persistent.progress.explore_amulet_hollow = 100;
  save.loop.health = 100;
  save.loop.healthDisclosed = false;
  save.loop.hydration = 100;
  save.loop.hydrationDisclosed = false;
  save.loop.satiety = 71;
  save.loop.satietyDisclosed = false;
  save.loop.resources ??= {};
  save.loop.resources.water_portion = 0;
  save.loop.resources.food_ration = 0;
  save.loop.resources.mana = 20;
  save.persistent.aptitude.evocation.level = 1;
  save.persistent.journal ??= { topics: [] };
  save.persistent.journal.topics = ["poi_hollow_spring"];

  const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
  await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
  await page.getByRole("button", { name: "Import save" }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();
  await nav.getByRole("button", { name: /World/ }).click();

  // A legitimately rendered known-danger Method reveals Health first. With no
  // carried water and no projected pressure yet, both needs remain undisclosed.
  await expect(page.locator(".health-status")).toBeVisible();
  await expect(page.getByRole("progressbar", { name: /Hydration:/ })).toHaveCount(0);
  await expect(page.getByRole("progressbar", { name: /Satiety:/ })).toHaveCount(0);

  // Complete the real known Cold Spring action. Its physical water grant makes
  // Hydration relevant after Health, while still-fed Satiety remains hidden.
  const spring = page.locator(".action-row", { hasText: "Fill water at the Cold Spring" });
  await expect(spring).toBeVisible();
  const fill = spring.getByRole("button", { name: /Fill water/ }).first();
  await fill.focus();
  await expect(fill).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Carried supplies")).toContainText("Water ×2", { timeout: 7_000 });
  await expect(page.getByRole("progressbar", { name: /Hydration:/ })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: /Satiety:/ })).toHaveCount(0);

  const sentry = page.locator(".action-row", { hasText: "Deal with the bandit sentry" });
  const evocation = sentry.getByRole("button", { name: /Evocation/ }).first();
  await expect(evocation).toBeVisible();
  await evocation.focus();
  await expect(evocation).toBeFocused();
  await page.keyboard.press("Enter");

  const activeMethod = page.locator(".task-method");
  await expect(activeMethod).toContainText("Approach: Evocation");
  await expect(activeMethod).toHaveCount(0, { timeout: 15_000 });
  await expect(page.getByText("Time is waiting", { exact: false })).toBeVisible();

  // The real dangerous action makes Rest relevant. Its exact projection now
  // makes Satiety a legitimate planning concern, completing the disclosure chain.
  await expect(page.getByRole("progressbar", { name: /Satiety:/ })).toBeVisible();
});

test("Slice 9 production supplies, advisories and auto-use emit one coherent accessible event", async ({ page }) => {
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);
  const nav = page.getByRole("navigation", { name: "Game screens" });

  await nav.getByRole("button", { name: /Settings/ }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  save.flags ??= {};
  save.flags.wore_amulet_once = true;
  save.flags.map_known_village_bellhollow = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "amulet_hollow";
  save.loop.activeTask = null;
  save.loop.ended = null;
  save.loop.health = 90;
  save.loop.healthDisclosed = true;
  save.loop.hydration = 40.1;
  save.loop.hydrationDisclosed = true;
  save.loop.satiety = 100;
  save.loop.satietyDisclosed = false;
  save.loop.resources ??= {};
  save.loop.resources.water_portion = 1;
  save.loop.resources.food_ration = 0;
  save.loop.resources.gold = 8;
  save.loop.log = [];
  save.persistent.journal ??= { topics: [] };
  save.persistent.journal.topics ??= [];
  if (!save.persistent.journal.topics.includes("poi_hollow_spring")) {
    save.persistent.journal.topics.push("poi_hollow_spring");
  }
  save.persistent.unlockedRegions ??= [];
  if (!save.persistent.unlockedRegions.includes("village_bellhollow")) {
    save.persistent.unlockedRegions.push("village_bellhollow");
  }

  const importCurrentSave = async () => {
    await nav.getByRole("button", { name: /Settings/ }).click();
    const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
    await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
    await page.getByRole("button", { name: "Import save" }).click();
    await expect(page.getByText("Save imported.")).toBeVisible();
  };

  await importCurrentSave();
  await nav.getByRole("button", { name: /World/ }).click();

  const spring = page.locator(".action-row", { hasText: "Fill water at the Cold Spring" });
  await expect(spring).toBeVisible();
  await expect(spring).toContainText("Water likely needed");

  // The same exact engine projection feeds the known direct route.
  await nav.getByRole("button", { name: /Routes/ }).click();
  await page.getByRole("button", { name: "Bellhollow" }).click();
  const route = page.locator(".route-execute");
  await expect(route).toContainText("Light exertion");
  await expect(route).toContainText("Water likely needed");

  await nav.getByRole("button", { name: /World/ }).click();
  const fill = spring.getByRole("button", { name: /Fill water/ }).first();
  await fill.focus();
  await expect(fill).toBeFocused();
  await page.keyboard.press("Enter");

  // Hydration crosses 40 after 120 lived seconds. The toast is the one polite
  // live announcement for this auto-use; the semantic state live region must
  // not separately announce the immediate recovery to Hydrated.
  const toastRegion = page.locator(".toasts[role='status']");
  await expect(toastRegion).toContainText("Water used automatically", { timeout: 6_000 });
  await expect(
    page.locator('[role="status"]', { hasText: "Water used automatically" }),
  ).toHaveCount(1);
  await expect(page.locator(".survival-announcement")).toHaveText("");

  // The Activity transcript contains one coherent routine-use event and no
  // transient "Dehydrated" event that was immediately resolved by that use.
  const expand = page.getByRole("button", { name: /Read the full transcript/ });
  await expect(expand).toBeVisible();
  await expand.click();
  const showActivity = page.getByRole("button", { name: /Show activity/ });
  await expect(showActivity).toBeVisible();
  await showActivity.click();
  await expect(page.locator("#story-log .log-entry", { hasText: "Routine supply" })).toHaveCount(1);
  await expect(page.locator("#story-log .log-entry", { hasText: "Dehydrated" })).toHaveCount(0);

  // Let the production spring action finish: the consumed carried portion is
  // gone and completion grants exactly two fresh portions.
  await expect(page.getByLabel("Carried supplies")).toContainText("Water ×2", { timeout: 7_000 });

  // Reuse the exported production save to exercise the real Bellhollow purchase
  // path rather than a synthetic resource grant.
  save.loop.currentRegionId = "village_bellhollow";
  save.loop.activeTask = null;
  save.loop.health = 90;
  save.loop.healthDisclosed = true;
  save.loop.hydration = 80;
  save.loop.hydrationDisclosed = true;
  save.loop.satiety = 60;
  save.loop.satietyDisclosed = true;
  save.loop.resources.water_portion = 0;
  save.loop.resources.food_ration = 0;
  save.loop.resources.gold = 8;
  save.loop.log = [];

  await importCurrentSave();
  await nav.getByRole("button", { name: /World/ }).click();
  const provisions = page.locator(".action-row", { hasText: "Buy travel provisions" });
  await expect(provisions).toBeVisible();
  await expect(provisions).toContainText("5m");
  await expect(provisions).toContainText("No exertion");
  await expect(provisions).toContainText("4 Gold");

  const buy = provisions.getByRole("button", { name: /Buy provisions/ }).first();
  await buy.focus();
  await expect(buy).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator('.res-chip[title="Gold"]')).toContainText("4");
  await expect(page.getByLabel("Carried supplies")).toContainText("Rations ×2", { timeout: 7_000 });
});


test("Slice 10 Routes exposes learned shortcuts truthfully with keyboard, pointer and compact-screen access", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByLabel("Text size").selectOption("1.3");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  save.flags ??= {};
  save.flags.wore_amulet_once = true;
  save.flags.map_known_village_bellhollow = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "amulet_hollow";
  save.loop.activeTask = null;
  save.loop.ended = null;
  save.loop.resources ??= {};
  save.loop.resources.water_portion = 0;
  save.loop.resources.food_ration = 0;
  save.persistent.journal ??= { topics: [] };
  save.persistent.journal.topics = ["poi_hollow_spring"];
  save.persistent.unlockedRegions ??= [];
  if (!save.persistent.unlockedRegions.includes("village_bellhollow")) {
    save.persistent.unlockedRegions.push("village_bellhollow");
  }
  save.persistent.progress ??= {};
  save.persistent.progress.explore_amulet_hollow = 20;
  save.persistent.progress.milestone_poi_hollow_spring = 1;

  const importCurrent = async () => {
    await nav.getByRole("button", { name: /Settings/ }).click();
    const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
    await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
    await page.getByRole("button", { name: "Import save" }).click();
    await expect(page.getByText("Save imported.")).toBeVisible();
  };

  await importCurrent();
  await nav.getByRole("button", { name: /Routes/ }).click();

  const hollowNode = page.locator('.map-region-node[aria-label*="The Hollow"]');
  const bellNode = page.locator('.map-region-node[aria-label*="Bellhollow"]');
  await expect(hollowNode).toBeVisible();
  await expect(bellNode).toBeVisible();

  const bellHit = bellNode.locator(".map-hit-target");
  const targetBox = await bellHit.boundingBox();
  expect(targetBox?.width ?? 0).toBeGreaterThanOrEqual(44);
  expect(targetBox?.height ?? 0).toBeGreaterThanOrEqual(44);

  await hollowNode.focus();
  await expect(hollowNode).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "The Hollow" })).toBeVisible();
  await expect(page.getByLabel("Known local preparation")).toContainText(
    "Known water source — Fill water at the Cold Spring",
  );
  await expect(page.getByText(/Water ×/)).toHaveCount(0);

  await bellNode.focus();
  await expect(bellNode).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByRole("heading", { name: "Bellhollow" })).toBeVisible();
  const route = page.locator(".route-execute");
  await expect(route.getByRole("button", { name: "Travel · 25m" })).toBeVisible();
  await expect(route).not.toContainText("Known shortcut in use");

  // Pointer activation uses the same region control; a touch browser synthesizes
  // this click from the same hit target, so there is no separate hover-only path.
  await hollowNode.click();
  await expect(page.getByRole("heading", { name: "The Hollow" })).toBeVisible();

  await nav.getByRole("button", { name: /World/ }).click();
  const springPoi = page.locator(".poi-chip", { hasText: "Cold Spring" });
  await expect(springPoi).toBeVisible();
  expect((await springPoi.innerText()).length).toBeGreaterThan("Cold Spring".length + 5);
  await expect(page.getByText("Herb Banks", { exact: true })).toHaveCount(0);

  let noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);

  save.persistent.journal.topics.push("poi_bellhollow_back_lanes");
  await importCurrent();
  await nav.getByRole("button", { name: /Routes/ }).click();

  const learnedBell = page.locator('.map-region-node[aria-label*="Bellhollow"]');
  await learnedBell.focus();
  await page.keyboard.press("Space");
  const learnedRoute = page.locator(".route-execute");
  await expect(learnedRoute.getByRole("button", { name: "Travel · 15m" })).toBeVisible();
  await expect(learnedRoute).toContainText("Known shortcut in use");

  noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);
});


test("Slice 11 deadline knowledge stays safe, strict and accessible at 400px / 1.3x", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByLabel("Text size").selectOption("1.3");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  save.flags ??= {};
  save.flags.wore_amulet_once = true;
  save.flags.ritual_layout_memorized = false;
  save.flags.deadline_terminal_exact_known = false;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "wizard_tower_inner";
  save.loop.activeTask = null;
  save.loop.pendingDialogue = null;
  save.loop.ended = null;
  save.loop.inLoopClockSec = 128400;
  save.loop.doomClock = {
    profileId: "catastrophe_uncorrected",
    totalDurationSec: 172800,
    elapsedSec: 128400,
  };
  save.loop.worldState ??= {};
  save.loop.worldState.terminal_coupling = "unresolved";
  save.loop.resolvedBoundaries = [];
  save.persistent.journal ??= { topics: [], discoveredVia: {}, discoveredIn: {} };
  save.persistent.journal.topics ??= [];
  for (const topic of [
    "topic_ritual_anchor",
    "evidence_glyph_grammar",
    "evidence_living_anchor",
    "evidence_flow_imbalance",
    "evidence_scale_error",
    "evidence_unified_proof",
    "evidence_candidate_screening",
    "evidence_vane_authorization",
  ]) {
    if (!save.persistent.journal.topics.includes(topic)) save.persistent.journal.topics.push(topic);
  }

  const importCurrent = async () => {
    await nav.getByRole("button", { name: /Settings/ }).click();
    const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
    await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
    await page.getByRole("button", { name: "Import save" }).click();
    await expect(page.getByText("Save imported.")).toBeVisible();
    await nav.getByRole("button", { name: /World/ }).click();
  };

  await importCurrent();
  await expect(page.locator(".rescue-status")).toContainText("terminal timing unknown");
  await expect(page.getByText("Day 2 · 12:00", { exact: true })).toHaveCount(0);
  await expect(page.locator(".catastrophe-forecast")).toHaveCount(0);

  save.flags.ritual_layout_memorized = true;
  await importCurrent();
  await expect(page.locator(".rescue-status")).toContainText(
    "Terminal lock comes in the later phase of the second day.",
  );
  await expect(page.getByText("Day 2 · 12:00", { exact: true })).toHaveCount(0);

  save.flags.deadline_terminal_exact_known = true;
  if (!save.persistent.journal.topics.includes("knowledge_terminal_coupling_exact")) {
    save.persistent.journal.topics.push("knowledge_terminal_coupling_exact");
  }
  await importCurrent();
  const rescue = page.locator(".rescue-status");
  await expect(rescue).toHaveAttribute("aria-label", /complete before Day 2 · 12:00/);
  await expect(rescue).toContainText("complete before Day 2 · 12:00");

  const confront = page.locator(".action-row", { hasText: "Confront Aldous Vane" });
  await expect(confront).toContainText("Too late — completion would reach or pass the known deadline.");
  const proofChoice = confront.getByRole("button", { name: /Present the unified proof/ }).first();
  await proofChoice.focus();
  await expect(proofChoice).toBeFocused();

  const noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);
});

test("Slice 11 summary and loop history mask hidden deadline timestamps", async ({ page }) => {
  await page.getByRole("button", { name: "A girl" }).click();
  await closeDialogue(page);
  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  save.flags ??= {};
  save.flags.wore_amulet_once = true;
  save.flags.deadline_terminal_exact_known = false;
  save.loop.loopNumber = 2;
  save.loop.ended = { cause: "death", headline: "The attempt ends." };
  save.loop.inLoopClockSec = 129600;
  save.loop.doomClock = {
    profileId: "catastrophe_uncorrected",
    totalDurationSec: 172800,
    elapsedSec: 129600,
  };
  save.loop.worldState ??= {};
  save.loop.worldState.terminal_coupling = "unresolved";
  save.loop.resolvedBoundaries = [];
  save.pendingSummary = {
    loopNumber: 2,
    cause: "death",
    headline: "The attempt ends.",
    flavor: "The loop pulls you back.",
    inLoopDurationSec: 129600,
    muscleMemory: { total: { __dec: "0" }, perAction: [] },
    aptitude: [],
    lore: [],
    journal: [],
    nextLoopNumber: 3,
    catastropheProfileId: "catastrophe_uncorrected",
  };
  save.persistent.loopHistory ??= [];
  save.persistent.loopHistory.push({
    loopNumber: 2,
    cause: "death",
    inLoopDurationSec: 129600,
    muscleMemoryGained: "0",
    notable: [],
    endedAtReal: Date.now(),
    catastropheProfileId: "catastrophe_uncorrected",
  });

  const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
  await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
  await page.getByRole("button", { name: "Import save" }).click();
  const summary = page.getByRole("dialog");
  await expect(summary).toContainText("Lasted time known only approximately of in-loop time.");
  await expect(summary).not.toContainText("1d 12h");

  await summary.getByRole("button", { name: "Begin Loop 3" }).click();
  await closeDialogue(page);
  await nav.getByRole("button", { name: /Journal/ }).click();
  await page.getByRole("button", { name: "Loops", exact: true }).click();
  const history = page.locator(".card", { hasText: "Loop History" });
  await expect(history).toContainText("time known only approximately");
  await expect(history).not.toContainText("1d 12h");
});


test("forced sentry state explains blocked travel and removes the misleading Stop control", async ({ page }) => {
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);
  const nav = page.getByRole("navigation", { name: "Game screens" });

  await nav.getByRole("button", { name: /Settings/ }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Exported save had no local path");
  const exported = readFileSync(downloadPath, "utf8").trim();
  const save = JSON.parse(Buffer.from(exported, "base64").toString("utf8"));

  save.flags ??= {};
  save.flags.wore_amulet_once = true;
  save.flags.map_known_village_bellhollow = true;
  save.flags.school_evocation_known = true;
  save.flags.magic_evocation_tier_2_known = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "amulet_hollow";
  save.loop.activeTask = null;
  save.loop.ended = null;
  save.loop.worldState ??= {};
  save.loop.worldState.sentry_hunt_active = true;
  save.loop.worldState.sentry_engaged = true;
  save.loop.worldState["engine:forcedActionId"] = "act_fight_bandit_sentry";
  save.loop.resources ??= {};
  save.loop.resources.mana = 20;
  save.persistent.aptitude.evocation.level = 1;
  save.persistent.unlockedRegions ??= [];
  if (!save.persistent.unlockedRegions.includes("village_bellhollow")) {
    save.persistent.unlockedRegions.push("village_bellhollow");
  }

  const importSave = async () => {
    await nav.getByRole("button", { name: /Settings/ }).click();
    const encoded = Buffer.from(JSON.stringify(save), "utf8").toString("base64");
    await page.getByPlaceholder("Paste an exported save here to import…").fill(encoded);
    await page.getByRole("button", { name: "Import save" }).click();
    await expect(page.getByText("Save imported.")).toBeVisible();
  };

  await importSave();
  await nav.getByRole("button", { name: /Schools/ }).click();
  const study = page.getByRole("button", { name: /Practice evocation forms/i });
  await expect(study).toBeDisabled();
  await expect(
    page.getByText(/Forced encounter — resolve Deal with the bandit sentry before studying/i),
  ).toBeVisible();

  await nav.getByRole("button", { name: /Routes/ }).click();
  await page.getByRole("button", { name: "Bellhollow" }).click();
  const travel = page.getByRole("button", { name: /Travel ·/ });
  await expect(travel).toBeDisabled();
  await expect(page.getByText(/Resolve Deal with the bandit sentry before leaving/i)).toBeVisible();

  save.loop.activeTask = {
    kind: "action",
    id: "act_fight_bandit_sentry",
    methodId: "method_evocation",
    label: "Deal with the bandit sentry",
    totalLoopSec: 600,
    remainingLoopSec: 600,
    animationCategory: "spellcast_evocation",
  };

  await importSave();
  await nav.getByRole("button", { name: /World/ }).click();
  await expect(page.locator(".task-method")).toContainText("Approach: Evocation");
  await expect(page.getByRole("button", { name: "Stop", exact: true })).toHaveCount(0);
  await expect(page.getByText(/Forced encounter — resolve Deal with the bandit sentry/i)).toBeVisible();
});

import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

async function exportSave(page, nav) {
  await nav.getByRole("button", { name: /Settings/ }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const path = await (await pending).path();
  if (!path) throw new Error("Exported save had no local path");
  return JSON.parse(Buffer.from(readFileSync(path, "utf8").trim(), "base64").toString("utf8"));
}

async function importSave(page, nav, save) {
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByPlaceholder("Paste an exported save here to import…")
    .fill(Buffer.from(JSON.stringify(save), "utf8").toString("base64"));
  await page.getByRole("button", { name: "Import save" }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();
  await nav.getByRole("button", { name: /World/ }).click();
}

async function bellhollowFixture(page) {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "A boy" }).click();
  for (let guard = 0; guard < 12; guard++) {
    const dialogue = page.locator(".dialogue-box");
    if (!(await dialogue.isVisible())) break;
    await dialogue.getByRole("button").first().click();
  }
  const nav = page.getByRole("navigation", { name: "Game screens" });
  const save = await exportSave(page, nav);
  save.settings.textScale = 1.3;
  save.flags.wore_amulet_once = true;
  save.flags.bandit_wall_cleared = true;
  delete save.flags.skill_shadowstep_known;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "village_bellhollow";
  save.loop.activeTask = null;
  save.loop.pendingDialogue = null;
  save.loop.ended = null;
  save.pendingSummary = null;
  await importSave(page, nav, save);
  return { nav, save };
}

async function expectFits(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
}

test("an earned sword sequence uses the normal dangerous fight at phone width", async ({ page }) => {
  await page.clock.install();
  const { nav, save } = await bellhollowFixture(page);
  save.loop.currentRegionId = "amulet_hollow";
  save.flags.bandit_wall_cleared = false;
  save.flags.known_old_campsite_sword = true;
  const reps = save.persistent.muscleMemory.lifetimeReps;
  reps.rep_task_act_fight_bandit_sentry = 12;
  reps.rep_group_combat = 12;
  const proof = "compound:hollow_sword_and_sentry:finishes";
  save.persistent.progress[proof] = 2;
  await importSave(page, nav, save);
  const start = page.locator("#world-sequence-hollow_sword_and_sentry > .task-button");
  await expect(start).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Get sword/ })).toBeEnabled();
  expect(await page.locator(".action-row[id]").evaluateAll((rows) => rows.slice(0, 2).map((row) => row.id)))
    .toEqual(["world-action-act_explore_amulet_hollow", "world-action-act_get_known_sword"]);

  save.persistent.progress[proof] = 3;
  await importSave(page, nav, save);
  const sequence = page.getByRole("region", { name: "Fight sentry sequence" });
  const hide = page.locator("#world-action-act_hide_in_hollow");
  await expect(hide.getByRole("button", { name: /^Hide/ })).toBeEnabled();
  await expect(sequence.getByRole("listitem")).toHaveCount(2);
  await expect(sequence.getByRole("button", { name: /Get sword first/ })).toBeDisabled();
  const pickup = sequence.getByRole("button", { name: /^Get sword/ });
  await expect(pickup).toBeEnabled();
  await expect(sequence).toContainText("Fight sentry");
  await expect(sequence).toContainText("The fight can still injure or kill you.");
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 10000)));
  await pickup.click();
  await expect(pickup.getByRole("progressbar")).toBeVisible();
  await expect(pickup).toContainText("left");
  await page.clock.runFor(1500);
  await expect(page.locator(".task-bar")).toHaveCount(0);
  await expect(page.locator("#world-action-act_fight_bandit_sentry")).toBeVisible();
  await importSave(page, nav, save);
  await start.press("Enter");
  await page.clock.runFor(1400);
  await expect(page.locator(".task-bar .label")).toContainText("Deal with the bandit sentry");
  await expect(page.locator(".sprite-dock canvas")).toHaveAttribute("data-pose", "sword");
  const actor = page.locator('[data-map-character="protagonist"]');
  await expect(actor).toHaveAttribute("data-pose", "sword");
  await expect(actor.locator('[data-player-layer="weapon"]')).toHaveAttribute("data-variant", "0");
  await expect(start).toContainText("Step 2 of 2");
  await expect(start).toHaveClass(/running/);
  await expect(start).not.toHaveClass(/retained/);
  expect(await start.evaluate((button) => getComputedStyle(button).backgroundImage)).toContain("linear-gradient");
  await expect(page.getByRole("button", { name: "Stop", exact: true })).toHaveCount(0);
  await page.clock.runFor(70_000);
  const dialogue = page.locator(".dialogue-box");
  for (let i = 0; i < 12 && await dialogue.isVisible(); i++) await dialogue.getByRole("button").first().click();
  await expect(hide).toHaveCount(0);
  const won = await exportSave(page, nav);
  expect(won.loop.worldState.sentry_down).toBe(true);
  expect(won.loop.worldState.path_open).toBe(true);
  expect(won.loop.health).toBeLessThan(100);
  await expectFits(page);
});

test("Bram is discoverable in the forest and seen in Bellhollow only after transport", async ({ page }) => {
  await page.clock.install();
  const { nav, save } = await bellhollowFixture(page);
  save.loop.currentRegionId = "forest_path";
  save.flags.map_known_village_bellhollow = true;
  save.loop.worldState.path_open = true;
  await importSave(page, nav, save);
  const press = async (name, ms) => {
    await page.getByRole("button", { name }).click();
    await page.clock.runFor(ms);
  };
  const dialogue = page.locator(".dialogue-box");
  const closeDialogue = async () => {
    for (let i = 0; i < 12 && await dialogue.isVisible(); i++) await dialogue.getByRole("button").first().click();
  };
  await expect(page.getByText("Bind Bram’s wound", { exact: true })).toHaveCount(0);
  await press(/^Follow the drag mark/, 21_000);
  await expect(dialogue).toContainText("split yew");
  await closeDialogue();
  await expect(page.locator(".action-row", { hasText: "Bind Bram’s wound" })).toContainText("Day 1 · 18:00");
  await press(/^Fold his sash/, 13_000);
  await press(/^Lift him carefully/, 13_000);
  await expect(dialogue).toContainText("Toren");
  await closeDialogue();

  await nav.getByRole("button", { name: /Routes/ }).click();
  await page.locator(".map-region-node").and(page.getByRole("button", { name: "Bellhollow", exact: true })).click();
  await press(/^Travel ·/, 21_000);
  await nav.getByRole("button", { name: /World/ }).click();
  await expect(page.getByText("Check on Bram at Maren’s bench", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Speak to Bram after his rest", { exact: true })).toHaveCount(0);
  await press(/^Ask Maren how he is doing/, 3500);
  await expect(dialogue).toContainText("Let him lie for now");
  await closeDialogue();

  const resting = await exportSave(page, nav);
  resting.loop.inLoopClockSec = resting.loop.doomClock.elapsedSec = 24 * 3600 - 1;
  await importSave(page, nav, resting);
  await press(/^Mingle/, 1000);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByText("Speak to Bram after his rest", { exact: true })).toHaveCount(0);
  const afterRescue = await exportSave(page, nav);
  afterRescue.loop.worldState.terminal_coupling = "prevented";
  afterRescue.loop.doomClock.profileId = "catastrophe_corrected";
  afterRescue.loop.doomClock.totalDurationSec = 120 * 3600;
  await importSave(page, nav, afterRescue);
  await press(/^Ask where he was headed/, 5500);
  await expect(dialogue).toContainText("Nella");
  await expectFits(page);
});

test("Cancel preserves the current action and confirm resets only the requested state", async ({ page }) => {
  await page.clock.install();
  const { nav } = await bellhollowFixture(page);
  const nativeDialogs = [];
  page.on("dialog", (dialog) => {
    nativeDialogs.push(dialog.type());
    void dialog.dismiss();
  });

  const reset = page.getByRole("button", { name: "Voluntary reset", exact: true });
  await page.getByRole("button", { name: /Mingle/ }).click();
  await reset.click();
  const loopPrompt = page.getByRole("dialog", { name: "End this loop?" });
  const cancelLoop = loopPrompt.getByRole("button", { name: "Cancel" });
  await expect(cancelLoop).toBeFocused();
  const remaining = await page.locator(".task-bar .label").innerText();
  await page.clock.runFor(2000);
  await expect(page.locator(".task-bar .label")).toHaveText(remaining);
  await cancelLoop.click();
  await expect(loopPrompt).toHaveCount(0);
  await expect(reset).toBeFocused();
  await expect(page.locator(".loopnum")).toHaveText("Loop 2");

  await reset.click();
  await loopPrompt.getByRole("button", { name: "End loop" }).click();
  await page.getByRole("button", { name: "Begin Loop 3", exact: true }).click();
  const dialogue = page.locator(".dialogue-box");
  for (let i = 0; i < 12 && await dialogue.isVisible(); i++) await dialogue.getByRole("button").first().click();
  await expect(page.locator(".loopnum")).toHaveText("Loop 3");

  await nav.getByRole("button", { name: /Settings/ }).click();
  const wipe = page.getByRole("button", { name: "Wipe save", exact: true });
  const wipePrompt = page.getByRole("dialog", { name: "Erase this save?" });
  await wipe.click();
  await wipePrompt.getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator(".loopnum")).toHaveText("Loop 3");

  await wipe.click();
  await wipePrompt.getByRole("button", { name: "Erase save", exact: true }).click();
  await expect(page.getByRole("button", { name: "A boy" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "A boy" })).toBeVisible();
  expect(nativeDialogs).toEqual([]);
});

test("field curricula explain their prerequisites at phone width", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  const lesson = page.locator(".action-row", { hasText: "Learn the approach from Toren" });
  await expect(lesson).toBeVisible();
  await expect(lesson).toContainText("a followed animal trail and more Tracking practice");
  const locked = lesson.getByRole("group", { name: /Unavailable/ });
  await expect(locked).toBeVisible();
  await locked.focus(); await expect(locked).toBeFocused();
  save.flags.tracked_first_animal = true;
  save.persistent.progress["skill:tracking:competence"] = 5;
  await importSave(page, nav, save);
  const button = lesson.getByRole("button", { name: /Learn the approach from Toren/ });
  await expect(button).toBeEnabled();
  await button.focus(); await expect(button).toBeFocused();
  await expectFits(page);
});

test("camp route warnings use retained observation and disappear for a prepared approach", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  save.flags.map_known_bandit_camp = true;
  save.loop.currentRegionId = "forest_path";
  save.loop.worldState.path_open = true;
  const selectCamp = async () => {
    await nav.getByRole("button", { name: /Routes/ }).click();
    const node = page.locator('.map-region-node[aria-label*="Bandit Camp"]');
    await node.focus(); await node.press("Enter");
  };
  await importSave(page, nav, save); await selectCamp();
  const route = page.locator(".route-execute");
  await expect(route.getByRole("button", { name: /Travel/ })).toBeEnabled();
  await expect(route).not.toContainText("Known danger");
  await expect(route).not.toContainText("the cart track is exposed");
  save.persistent.journal.topics.push("topic_bandit_movements");
  await importSave(page, nav, save); await selectCamp();
  await expect(route).toContainText("the cart track is exposed");
  save.persistent.journal.topics.push("topic_camp_guarded_approach");
  await importSave(page, nav, save); await selectCamp();
  await expect(route).toContainText("Known danger — the guarded approach exposes you to the patrol.");
  await expect(route.getByRole("button", { name: /Travel/ }))
    .toHaveAttribute("aria-describedby", "arrival-danger-warning");
  await expectFits(page);
  save.flags.camp_patrol_approach_known = true;
  save.persistent.progress["skill:tracking:competence"] = 5;
  save.persistent.progress["skill:sneaking:competence"] = 5;
  await importSave(page, nav, save); await selectCamp();
  await expect(route).not.toContainText("Known danger");
  await expect(route).not.toContainText("the cart track is exposed");
});

test("Sema's delivery shows exact physical costs and resets the key at phone width", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  save.flags.sema_commission_known = true;
  save.loop.resources.herbs = 100;
  save.loop.resources.ruined_boar_tusks = 1;
  await importSave(page, nav, save);
  const delivery = page.locator(".action-row", { hasText: "Bring Sema a mature inkcap" });
  const button = delivery.getByRole("button", { name: /Hand Sema the fresh inkcap/ });
  await expect(delivery).toContainText("1 Silver-gill inkcap");
  await expect(button).toBeDisabled();
  save.loop.resources.inkcap_sample = 1;
  save.persistent.journal.topics.push("topic_glyph_first_repair");
  await importSave(page, nav, save);
  await expect(button).toBeEnabled(); await button.focus(); await expect(button).toBeFocused();
  await button.press("Enter");
  await expect(page.getByText("Approach: Hand Sema the fresh inkcap", { exact: true })).toBeVisible();
  await expect(delivery).toHaveCount(0, { timeout: 15_000 });
  const speech = page.locator(".dialogue-box");
  await expect(speech).toContainText("the stain catches in the grain");
  await speech.getByRole("button", { name: "Continue", exact: true }).click();
  await speech.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(speech).toContainText("The chip held when I lifted my hand");
  await speech.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(speech).toContainText("If the pull comes with you");
  for (let guard = 0; guard < 5; guard++) {
    const dialogue = page.locator(".dialogue-box");
    if (!(await dialogue.isVisible())) break;
    await dialogue.getByRole("button").first().click();
  }
  const earned = await exportSave(page, nav);
  expect(Number(earned.loop.resources.sema_archive_key.__dec)).toBe(1);
  expect(Number(earned.loop.resources.inkcap_sample.__dec)).toBe(0);
  await page.getByRole("button", { name: "Voluntary reset", exact: true }).click();
  await page.getByRole("dialog", { name: "End this loop?" }).getByRole("button", { name: "End loop" }).click();
  await page.getByRole("button", { name: "Begin Loop 3", exact: true }).click();
  for (let guard = 0; guard < 12; guard++) {
    const dialogue = page.locator(".dialogue-box");
    if (!(await dialogue.isVisible())) break;
    await dialogue.getByRole("button").first().click();
  }
  const reset = await exportSave(page, nav);
  expect(Number(reset.loop.resources.sema_archive_key.__dec)).toBe(0);
  await expectFits(page);
});

test("cabinet discovery, partial literacy and current access stay distinct at phone width", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  save.flags.sema_commission_known = true;
  await importSave(page, nav, save);
  const primer = page.locator(".action-row", { hasText: "Study the cabinet’s Glyphs scroll" });
  await expect(primer).toHaveCount(0);
  const cabinet = page.locator(".action-row", { hasText: "Read with Sema at the cabinet" });
  await expect(cabinet.getByRole("group", { name: /Unavailable/ })).toContainText("key from this loop");
  save.loop.resources.sema_archive_key = 1;
  await importSave(page, nav, save);
  await cabinet.getByRole("button", { name: /Have Sema open the cabinet/ }).click();
  await expect(primer).toBeVisible({ timeout: 10_000 });
  await expect(page.locator(".action-row", { hasText: "Read the Evocation primer" })).toHaveCount(0);
  for (let guard = 0; guard < 8; guard++) {
    const dialogue = page.locator(".dialogue-box");
    if (!(await dialogue.isVisible())) break;
    await dialogue.getByRole("button").first().click();
  }
  await expect(primer).toContainText("The shrine is where you can try the repair for yourself.");
  await primer.getByRole("button", { name: /Work through the two marks/ }).click();
  await expect.poll(async () => parseFloat(await page.locator(".task-bar .fill").evaluate((el) => el.style.width)), { timeout: 12_000 })
    .toBeGreaterThan(10);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  const partial = await exportSave(page, nav);
  expect(partial.persistent.progress.work_magic_foundation_glyphs).toBeGreaterThan(0);
  expect(partial.flags.magic_glyphs_foundation_known).not.toBe(true);
  partial.loop.resources.sema_archive_key = 0; partial.loop.worldState.magic_cabinet_open = false;
  await importSave(page, nav, partial);
  await expect(primer).toContainText("Retained across loops");
  const locked = primer.getByRole("group", { name: /Unavailable/ });
  await expect(locked).toContainText("an open cabinet and Sema’s key from this loop");
  await locked.focus(); await expect(locked).toBeFocused(); await expectFits(page);
});

test("completed foundations grant comprehension without Aptitude or future tier spoilers", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  save.flags.sema_commission_known = true; save.flags.magic_cabinet_seen = true; save.flags.magic_reference_scrolls_seen = true;
  save.loop.resources.sema_archive_key = 1; save.loop.worldState.magic_cabinet_open = true;
  save.persistent.progress.work_magic_foundation_evocation = 90;
  await importSave(page, nav, save);
  const primer = page.locator(".action-row", { hasText: "Read the Evocation primer" });
  await primer.getByRole("button", { name: /Read the Evocation primer/ }).click();
  await expect(primer).toHaveCount(0, { timeout: 10_000 });
  await nav.getByRole("button", { name: /Journal/ }).click();
  const archive = page.getByRole("region", { name: "Completed tasks" });
  await archive.locator("summary").click();
  await expect(archive).toContainText("Read the Evocation primer");
  const complete = await exportSave(page, nav);
  expect(complete.flags.magic_evocation_foundation_known).toBe(true);
  expect(complete.persistent.aptitude.evocation.level).toBe(0);
  expect(Number(complete.persistent.aptitude.evocation.xp.__dec)).toBe(0);
  await nav.getByRole("button", { name: /Schools/ }).click();
  const named = page.locator(".school-card", { hasText: "Evocation" });
  await expect(named).toContainText("Practical study needs a first formula or lesson.");
  await expect(named).not.toContainText("Undiscovered School");
  await expect(named).not.toContainText("XP");
  await expect(named.getByRole("button")).toHaveCount(0);
  await expect(named.locator(".school-tiers")).toHaveCount(0);
  await expect(page.locator(".school-card h3", { hasText: "Life" })).toHaveCount(0);
  await expectFits(page);
  complete.flags.school_evocation_known = true;
  complete.flags.school_life_known = true;
  complete.flags.trail_dressing_recipe_known = true;
  await importSave(page, nav, complete);
  await nav.getByRole("button", { name: /Schools/ }).click();
  const school = page.locator(".school-card", { hasText: "Evocation" });
  await expect(school).toContainText("Further instruction is needed.");
  await expect(school.locator(".school-tiers")).not.toContainText("Torrent");
  await expect(school.locator(".school-tiers")).not.toContainText("Storm");
  const practicalLife = page.locator(".school-card", { hasText: "Life · First form learned" });
  await expect(practicalLife).toContainText("Mana in living systems.");
  await expect(practicalLife).not.toContainText("living anchor");
  await expectFits(page);
});

test("the Journal records a completed watch drill and links back to practice", async ({ page }) => {
  await page.clock.install();
  const { nav } = await bellhollowFixture(page);
  const journal = page.locator(".journal-view");
  const skills = async () => {
    await nav.getByRole("button", { name: /Journal/ }).click();
    await journal.getByRole("button", { name: "Skills", exact: true }).click();
  };
  await skills();
  const card = journal.getByRole("region", { name: "Swordsmanship" });
  await expect(card).toHaveCount(0);
  await nav.getByRole("button", { name: /World/ }).click();
  const drill = page.locator("#world-action-act_practice_watch_swordplay");
  await drill.getByRole("button", { name: /Take a turn with the watch/ }).click();
  await page.clock.runFor(16000);
  await skills();
  await expect(card).toContainText("How to learn");
  await expect(card).toContainText("Practice");
  await expect(card).toContainText("Serah");
  await expect(card).not.toContainText("Power Slash");
  await expectFits(page);
  await card.getByRole("button", { name: /Show task/ }).click();
  await expect(drill).toBeFocused();
});

test("Glyphs II study opens after the shrine's three separate workings", async ({ page }) => {
  test.slow();
  await page.clock.install();
  const { nav, save } = await bellhollowFixture(page);
  save.flags.school_glyphs_known = true;
  save.flags.magic_glyphs_foundation_known = true;
  save.loop.currentRegionId = "amulet_hollow";
  save.persistent.journal.topics.push("poi_hollow_shrine");
  await importSave(page, nav, save);
  await expect(page.locator("#world-action-act_study_glyph_margin")).toHaveCount(0);
  await nav.getByRole("button", { name: /Journal/ }).click();
  const words = page.locator(".journal-quest").filter({ hasText: "Words in the Hollow stone" });
  await words.locator("summary").first().click();
  await expect(words.locator(".journal-hint")).toContainText("Choose Glyphs in Schools");
  await expect(words).not.toContainText("Release");
  save.persistent.aptitude.glyphs.level = 1;
  await importSave(page, nav, save);
  const schools = nav.getByRole("button", { name: /Schools/ });
  await schools.click();
  const card = page.locator(".school-card").filter({ has: page.getByRole("heading", { name: /Glyphs/ }) });
  await expect(card).toContainText("Learn the next form before studying tier 2.");
  await expect(card.locator(".tier-row.reached")).toContainText("Mastered");
  await expect(card.getByRole("button")).toHaveCount(0);
  await expect(card.locator(".xp-bar")).toHaveCount(0);
  const world = nav.getByRole("button", { name: /World/ });
  await world.click();
  const row = id => page.locator(`#world-action-act_${id}`);
  const work = async (id, seconds) => {
    await row(id).getByRole("button").first().click();
    await page.clock.runFor(seconds * 1000);
  };
  const reset = async number => {
    await page.getByRole("button", { name: "Voluntary reset", exact: true }).click();
    await page.getByRole("dialog", { name: "End this loop?" }).getByRole("button", { name: "End loop" }).click();
    await page.getByRole("button", { name: `Begin Loop ${number}`, exact: true }).click();
    for (let i = 0; i < 12; i++) {
      const dialogue = page.locator(".dialogue-box");
      if (!(await dialogue.isVisible())) break;
      await dialogue.getByRole("button").first().click();
    }
    await world.click();
  };
  await work("study_glyph_margin", 36);
  await work("watch_hollow_shrine_glyphs", 26);
  await expect(row("test_glyph_release")).toContainText("glazed the thin edge");
  await expect(row("clean_hollow_shrine_glyphs")).toHaveCount(0);
  await reset(3);
  await work("test_glyph_release", 36);
  await expect(row("read_hollow_shrine_glyphs")).toContainText("glazed the thin edge");
  await reset(4);
  await work("read_hollow_shrine_glyphs", 41);
  await schools.click();
  await expect(card).toContainText("XP toward tier 2");
  await expectFits(page);
  await card.getByRole("button").click();
  await expect(card.getByRole("button", { name: "Stop studying" })).toBeEnabled();
});

test("safe ward observation teaches the specific warning without forcing a death", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  save.loop.currentRegionId = "wizard_tower_inner";
  await importSave(page, nav, save);
  const attack = page.locator(".action-row", { hasText: "Strike at Vane" });
  await expect(attack).not.toContainText("Known danger");
  const observe = page.locator(".action-row", { hasText: "Observe the blue boundary" });
  const button = observe.getByRole("button", { name: /Observe the blue boundary/ });
  await button.focus(); await button.press("Enter");
  await expect(observe).toHaveCount(0, { timeout: 15_000 });
  await expect(attack).toContainText("Known danger — striking Vane triggers the ward’s response.");
  const observed = await exportSave(page, nav);
  expect(observed.flags.vane_ward_response_known).toBe(true);
  expect(observed.flags.vane_ward_release_known).not.toBe(true);
  expect(observed.loop.health).toBe(100); await expectFits(page);
});

test("an older save after pleading shows the way forward in the chamber at phone width", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  save.loop.currentRegionId = "wizard_tower_inner";
  Object.assign(save.loop.worldState, {
    gate_open: true,
    done_act_confront_wizard: true,
    confront_mode: "plead",
    terminal_coupling: "unresolved",
  });
  save.flags.map_known_wizard_tower_inner = true;
  save.loop.firedEvents.push("evt_ending_plead");
  save.persistent.journal.topics.push("topic_ritual_anchor");
  await importSave(page, nav, save);
  const confront = page.locator("#world-action-act_confront_wizard");
  await expect(confront).toContainText("Fuse proof from the glyph rings");
  await expect(confront).toContainText("Evocation III, Mana Fusion II and 60 mana");
  await expect(confront.getByRole("button", { name: /Just plead/ })).toHaveCount(0);
  await expect(confront).not.toContainText("done this loop");
  await nav.getByRole("button", { name: /Journal/ }).click();
  await expect(page.getByText("Read the candidate screening record in Vane’s study.", { exact: true })).toBeVisible();
  await expectFits(page);
});

test("releasing the ward preserves the distinct confrontation and baseline clock", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  save.loop.currentRegionId = "wizard_tower_inner";
  save.flags.vane_ward_response_known = true; save.flags.vane_ward_release_known = true;
  save.flags.school_glyphs_known = true; save.flags.magic_glyphs_tier_2_known = true;
  save.persistent.aptitude.glyphs.level = 2;
  save.persistent.journal.topics.push("topic_vane_ward_response", "topic_vane_ward_release");
  await importSave(page, nav, save);
  const release = page.locator(".action-row", { hasText: "Open the ward’s release clause" });
  await expect(release).not.toContainText("Known danger");
  const button = release.getByRole("button", { name: /Open the ward’s release clause/ });
  await button.focus(); await expect(button).toBeFocused(); await button.press("Enter");
  await expect(release).toHaveCount(0, { timeout: 20_000 });
  await expect(page.locator(".action-row", { hasText: "Strike at Vane" })).toHaveCount(0);
  const confront = page.locator(".action-row", { hasText: "Confront Aldous Vane" });
  await expect(confront.getByRole("button", { name: /^Do it — Just plead/ })).toBeEnabled();
  const opened = await exportSave(page, nav);
  expect(opened.loop.worldState.ward_released).toBe(true);
  expect(opened.loop.worldState.done_act_confront_wizard).not.toBe(true);
  expect(opened.loop.doomClock.totalDurationSec).toBe(48 * 3600); await expectFits(page);
});

test("Sneaking instruction, legacy access and plateau stay truthful at 400px / 1.3x", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  const practice = page.locator(".action-row", { hasText: "Practice quiet footwork" });
  const lesson = page.locator(".action-row", { hasText: "Learn quiet footwork from Serah" });
  await expect(lesson).toBeVisible();
  await expect(lesson.getByRole("button", { name: /Learn quiet footwork/ })).toContainText("15m");
  await expect(practice).toHaveCount(0);

  save.flags.skill_shadowstep_known = true;
  await importSave(page, nav, save);
  await expect(lesson).toHaveCount(0);
  await expect(practice).toBeVisible();
  const button = practice.getByRole("button", { name: /Practice quiet footwork/ });
  await expect(button).toContainText("10m");
  await expect(button).toHaveClass(/retained/);
  await expect(button).toContainText("Practice carries across loops");
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await button.focus();
  await expect(button).toBeFocused();
  await expectFits(page);
  await nav.getByRole("button", { name: /Mastery/ }).click();
  await expect(page.getByText("Sneaking", { exact: true })).toHaveCount(0);

  save.persistent.progress["skill:sneaking:competence"] = 30;
  save.persistent.progress["skill:sneaking:known"] = 1;
  await importSave(page, nav, save);
  await expect(button).toBeEnabled();
  await expect(practice).toContainText("Fixed drill time");
  await nav.getByRole("button", { name: /Learning/ }).click();
  const skill = page.locator(".mastery-row", { hasText: "Sneaking" });
  await expect(skill.getByRole("progressbar", { name: "Sneaking: Beginner → Intermediate" })).toHaveAttribute("value", "60");
  await expect(skill).toContainText("Skill speed 1.60×");
  await expect(skill).toContainText("Self-taught limit reached");
  await expect(skill).toContainText("Find an instructor to open Intermediate.");
  await expect(skill).not.toContainText("Expert");
  await expectFits(page);

  save.persistent.progress["skill:sneaking:ceiling"] = 50;
  save.persistent.progress["skill:sneaking:competence"] = 34;
  await importSave(page, nav, save);
  await nav.getByRole("button", { name: /Learning/ }).click();
  await expect(skill.getByRole("progressbar", { name: "Sneaking: Beginner → Intermediate" })).toHaveAttribute("value", "68");
  await expect(skill).not.toContainText("Self-taught limit reached");

  save.persistent.progress["skill:sneaking:competence"] = 50;
  save.flags.technique_sneaking = true;
  await importSave(page, nav, save);
  await nav.getByRole("button", { name: /Learning/ }).click();
  await expect(skill.getByRole("progressbar", { name: "Sneaking: Intermediate reached" })).toHaveAttribute("value", "100");
  await expect(skill.getByRole("progressbar")).toHaveCount(1);
  await expect(skill).toContainText("Slow Breath");
  await expect(skill).not.toContainText("Expert");

  save.persistent.progress["skill:sneaking:ceiling"] = 70;
  await importSave(page, nav, save);
  await nav.getByRole("button", { name: /Learning/ }).click();
  await expect(skill.getByRole("progressbar", { name: "Sneaking: Intermediate → Expert" })).toHaveAttribute("value", "0");
});

test("Serah's long training shift shows accelerated playback and retains practice after Stop", async ({ page }) => {
  await page.clock.install();
  const { nav, save } = await bellhollowFixture(page);
  save.flags.serah_swordsmanship_source_known = true;
  save.persistent.progress["skill:swordsmanship:known"] = 1;
  save.persistent.progress["skill:swordsmanship:ceiling"] = 50;
  save.persistent.progress["skill:swordsmanship:competence"] = 25;
  await importSave(page, nav, save);
  const show = page.locator("#world-action-act_show_serah_current_form");
  const course = page.locator("#world-action-act_continue_sword_training_with_serah");
  await expect(course).toContainText("Show Serah your form");
  await show.getByRole("button").first().click();
  await page.clock.runFor(6000);
  await expect(show).toHaveCount(0);
  await course.getByRole("button").first().click();
  await expect(page.locator(".sprite-dock canvas")).toHaveAttribute("data-pose", "sword");
  await expect(page.locator('[data-map-character="protagonist"] [data-player-layer="weapon"]')).toHaveAttribute("data-variant", "1");
  await page.clock.runFor(25_000);
  await expect(page.getByText(/Focused training · [2-9]\.\d× playback/)).toBeVisible();
  await expect(course.getByRole("progressbar", { name: "Retained work progress" })).toBeVisible();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(course).toHaveCount(0);
  expect((await exportSave(page, nav)).persistent.progress.work_serah_sword_course).toBeGreaterThan(1500);
  await expectFits(page);
});

test("Toren's Cartography lets you mark known places at phone width", async ({ page }) => {
  await page.clock.install();
  const { nav, save } = await bellhollowFixture(page);
  save.flags.map_known_village_bellhollow = true;
  save.persistent.progress["skill:tracking:known"] = 1;
  save.persistent.progress["skill:tracking:ceiling"] = 50;
  save.persistent.progress["skill:tracking:competence"] = 50;
  await importSave(page, nav, save);
  await page.locator("#world-action-act_learn_technique_tracking").getByRole("button").first().click();
  await page.clock.runFor(5000);
  const dialogue = page.locator(".dialogue-box");
  await expect(dialogue).toBeVisible();
  for (let i = 0; i < 8 && await dialogue.isVisible(); i++) {
    await dialogue.getByRole("button").first().click();
  }
  await nav.getByRole("button", { name: /Routes/ }).click();
  await page.getByLabel("Known destinations").selectOption("village_bellhollow");
  await page.getByRole("button", { name: "Mark this place on your map" }).click();
  await expect(page.getByRole("button", { name: /Bellhollow.*marked on your map/ })).toBeVisible();
  expect((await exportSave(page, nav)).persistent.progress["cartography:village_bellhollow"]).toBe(1);
  await expectFits(page);
});

test("Sneaking cancellation retains learning without recognition until positive practice resolves", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  save.flags.skill_shadowstep_known = true;
  await importSave(page, nav, save);
  const practice = page.locator(".action-row", { hasText: "Practice quiet footwork" });
  const button = practice.getByRole("button", { name: /Practice quiet footwork/ });
  await button.focus();
  await button.press("Enter");
  await expect(page.getByText("Approach: Practice quiet footwork", { exact: true })).toBeVisible();
  await expect.poll(async () => parseFloat(await page.locator(".task-bar .fill").evaluate((el) => el.style.width)))
    .toBeGreaterThan(10);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  const cancelled = await exportSave(page, nav);
  expect(cancelled.persistent.progress["skill:sneaking:competence"]).toBeGreaterThan(0);
  expect(cancelled.persistent.progress["skill:sneaking:known"]).toBeUndefined();
  await importSave(page, nav, cancelled);
  await nav.getByRole("button", { name: /Mastery/ }).click();
  await expect(page.getByText("Sneaking", { exact: true })).toHaveCount(0);
  await nav.getByRole("button", { name: /World/ }).click();
  await button.click();
  await expect(nav.getByRole("button", { name: /Learning/ })).toBeVisible({ timeout: 15_000 });
  await nav.getByRole("button", { name: /Learning/ }).click();
  const skill = page.locator(".mastery-row", { hasText: "Sneaking" });
  const rank = skill.getByRole("progressbar", { name: "Sneaking: Beginner → Intermediate" });
  await expect(rank).toBeVisible();
  expect(Number(await rank.getAttribute("value"))).toBeGreaterThan(0);
  await expect(page.getByRole("heading", { name: "Mastery / Familiarity" })).toBeVisible();
  await expectFits(page);
});

test("Toren's completed lesson gives an old save a practice lead, not competence", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  save.flags.tracking_curriculum_known = true;
  save.flags.map_known_bandit_camp = true;
  save.loop.currentRegionId = "forest_path";
  save.loop.worldState.path_open = true;
  await importSave(page, nav, save);
  const work = page.locator(".action-row", { hasText: "Trace a covered approach" });
  await expect(work).toContainText("Needs more Tracking practice");
  await expect(work).toContainText("western bracken");
  await nav.getByRole("button", { name: /Learning/ }).click();
  await expect(page.getByText("Introduced · not yet practiced")).toBeVisible();
  await expectFits(page);

  save.loop.currentRegionId = "amulet_hollow";
  save.persistent.progress.explore_amulet_hollow = 60;
  save.persistent.journal.topics.push("poi_hollow_game_trail");
  await importSave(page, nav, save);
  const trail = page.locator(".poi-chip").filter({ hasText: "The Deer Trail" });
  await expect(trail).toContainText("found, not yet followed");
  await expect(trail).not.toHaveClass(/locked/);
  await expect(page.getByRole("button", { name: /Compare familiar marks/ })).toBeEnabled();
  await expect(page.getByRole("button", { name: /Compare prints at the seep/ })).toBeEnabled();
  await expect(page.getByRole("group", { name: /Follow the connected signs. Unavailable/ })).toHaveCount(0);
  await expectFits(page);

  save.loop.currentRegionId = "forest_path";
  save.flags.camp_patrol_approach_known = true;
  save.persistent.progress.work_camp_patrol_approach = 100;
  await importSave(page, nav, save);
  await expect(work).toHaveCount(0);
  await nav.getByRole("button", { name: /Journal/ }).click();
  const archive = page.getByRole("region", { name: "Completed tasks" });
  await archive.locator("summary").click();
  await expect(archive.getByText("Trace a covered approach", { exact: false }).first()).toBeVisible();
});

test("World follows the chase with the actual travel cost and keeps the creek search", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  delete save.flags.wore_amulet_once;
  save.flags.map_known_orchard_gate = true;
  save.flags.map_known_fallen_oak = true;
  save.loop.loopNumber = 1;
  save.loop.currentRegionId = "orchard_row";
  save.loop.worldState = { raid_happened: true, chase_started: true };
  await importSave(page, nav, save);
  const next = page.getByRole("button", { name: /Follow the trail to The Old Stile · 5m 0s/ });
  await expect(next).toBeEnabled();
  await next.focus();
  await next.press("Enter");
  await expect(page.getByText(/Traveling to The Old Stile/)).toBeVisible();
  await expect(page.locator(".sprite-dock canvas")).toHaveAttribute("data-pose", "run");
  await expectFits(page);

  save.loop.currentRegionId = "creek_ford";
  save.loop.worldState.left_orchard = true;
  await importSave(page, nav, save);
  const fallenOak = page.getByRole("button", { name: /Follow the trail to The Fallen Oak/ });
  await expect(fallenOak).toHaveCount(0);
  save.loop.worldState.trail_found = true;
  await importSave(page, nav, save);
  await expect(fallenOak).toBeEnabled();
});

test("Routes previews the next mapped leg without traveling or charging time", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  save.loop.currentRegionId = "bandit_camp";
  save.loop.worldState.path_open = true;
  save.flags.map_known_wizard_tower_outer = true;
  save.flags.map_known_forest_path = true;
  save.persistent.journal.topics.push("topic_wizard_trail");
  await importSave(page, nav, save);
  await nav.getByRole("button", { name: /Routes/ }).click();
  await page.getByRole("button", { name: "Tower Approach" }).press("Enter");
  const clock = await page.locator(".world-clock").innerText();
  await expect(page.getByText(/Known route: Forest Path → Tower Approach/)).toBeVisible();
  await page.getByRole("button", { name: "Show first leg to Forest Path" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Forest Path" })).toBeFocused();
  await expect(page.getByRole("button", { name: /^Travel ·/ })).toBeEnabled();
  await expect(page.locator(".world-clock")).toHaveText(clock);
  await expect(page.getByRole("button", { name: "Bandit Camp, current location" })).toBeVisible();
  await expectFits(page);
});

test("a mushroom death teaches a new choice on the next loop at phone width", async ({ page }) => {
  const { nav, save } = await bellhollowFixture(page);
  save.flags.sema_commission_known = true;
  save.loop.currentRegionId = "amulet_hollow";
  save.persistent.journal.topics.push("poi_hollow_herb_banks");
  await importSave(page, nav, save);
  const darkRing = page.locator(".action-row", { hasText: "Taste the dark-ring mushroom" });
  const paleRib = page.locator(".action-row", { hasText: "Identify the pale-rib mushroom" });
  await expect(paleRib.getByRole("group", { name: /Unavailable/ })).toContainText("firsthand memory");
  await expect(darkRing).not.toContainText("Known danger");
  await darkRing.getByRole("button", { name: /Taste the dark-ring mushroom/ }).click();
  await page.getByRole("button", { name: "Begin Loop 3", exact: true }).click();
  for (let guard = 0; guard < 12; guard++) {
    const dialogue = page.locator(".dialogue-box");
    if (!(await dialogue.isVisible())) break;
    await dialogue.getByRole("button").first().click();
  }
  await expect(darkRing).toContainText("You died after tasting this dark-ring mushroom");
  await expect(paleRib.getByRole("button", { name: /Taste the pale-rib specimen/ })).toBeEnabled();
  await expectFits(page);
});

test("The witch's false trail teaches a clue and the hare's real limit ends live work", async ({ page }) => {
  test.slow();
  await page.clock.install();
  const { nav, save } = await bellhollowFixture(page);
  save.flags.map_known_forest_path = true;
  save.flags.map_known_village_bellhollow = true;
  save.loop.worldState.path_open = true;
  save.flags.trail_dressing_recipe_known = true;
  await importSave(page, nav, save);
  const action = (text) => page.locator(".action-row", { hasText: text });
  await action("Ask Maren about the roots tied with green thread").getByRole("button", { name: /Show Maren the fold/ }).click();
  await page.clock.runFor(16_000);
  const travel = async (name) => {
    await nav.getByRole("button", { name: /Routes/ }).click();
    const region = page.locator(".map-region-node").and(page.getByRole("button", { name: new RegExp(name) }));
    // Focus/select separately from the physical travel command.
    await expect(region).toHaveCount(1);
    await region.focus();
    await region.press("Enter");
    await page.locator(".route-execute").getByRole("button", { name: /^Travel/ }).click();
    await page.clock.runFor(31_000);
    await nav.getByRole("button", { name: /World/ }).click();
    await expect(page.locator(".region-title")).toHaveText(name);
  };
  await travel("Forest Path");
  await travel("Witch's Clearing");
  const detour = action("Follow the hare tracks to the upper pool");
  await expect(detour).toContainText(/2h/);
  await detour.getByRole("button", { name: /Follow the hare tracks/ }).click();
  await page.clock.runFor(121_000);
  const learned = page.getByRole("region", { name: "What the attempt taught you" });
  await expect(learned).toContainText("Examine the hare’s binding with the witch");
  await expect(learned).toContainText("riverweed");
  await action("Examine the hare’s binding with the witch").getByRole("button", { name: /Feel which root/ }).click();
  await page.clock.runFor(36_000);
  await expect(page.locator(".dialogue-box")).toContainText("That’s your own pulse");
  await page.locator(".dialogue-box").getByRole("button").first().click();
  const afterWindow = page.getByRole("region", { name: "Fieldwork plans" });
  await expect(afterWindow.getByRole("heading", { name: "Next loop" })).toBeVisible();
  const closedTrial = action("Help the witch test the hare's bindings").getByRole("group", { name: /Unavailable/ }).first();
  await expect(closedTrial).toContainText("Hare prints lead into the bracken");
  await expect(closedTrial).toContainText("15:00");
  await expect(closedTrial).not.toContainText("pulse-root");
  await nav.getByRole("button", { name: /Journal/ }).click();
  await expect(afterWindow).toContainText("Still worth doing this loop");
  await expect(afterWindow).toContainText("Hare prints lead into the bracken");
  await page.getByRole("button", { name: "Notes", exact: true }).click();
  await expect(page.locator(".journal-topic", { hasText: "Ruled out: Follow the hare tracks" })).toContainText("riverweed");
  await page.getByRole("button", { name: "Voluntary reset", exact: true }).click();
  await page.getByRole("dialog", { name: "End this loop?" }).getByRole("button", { name: "End loop" }).click();
  await page.getByRole("button", { name: "Begin Loop 3", exact: true }).click();
  for (let guard = 0; guard < 12; guard++) {
    const dialogue = page.locator(".dialogue-box");
    if (!(await dialogue.isVisible())) break;
    await dialogue.getByRole("button").first().click();
  }
  await nav.getByRole("button", { name: /World/ }).click();
  await action("Lift a fresh pulse-root").getByRole("button", { name: /Lift the root/ }).click();
  await page.clock.runFor(11_000);
  await travel("Forest Path");
  await travel("Witch's Clearing");
  await expect(detour).toHaveCount(0);
  await expect(afterWindow).toHaveCount(0);

  await expect(action("Examine the hare’s binding with the witch")).toHaveCount(0);
  const trial = action("Help the witch test the hare's bindings");
  await trial.getByRole("button", { name: /Do it — Follow the thread that pulses/ }).click();
  await page.clock.runFor(46_000);
  await expectFits(page);
  const result = await exportSave(page, nav);
  expect(result.flags.magic_life_foundation_known).toBe(true);
  expect(result.loop.inLoopClockSec).toBeLessThan(3 * 3600);
});

test("the ferry's afternoon opening and fieldwork plan are clear at phone width", async ({ page }) => {
  await page.clock.install();
  const { nav, save } = await bellhollowFixture(page);
  save.loop.currentRegionId = "bell_relay";
  save.flags.scroll_magitek_lead = true;
  save.flags.scroll_magitek_observed = true;
  save.flags.map_known_bell_relay = true;
  save.flags.map_known_village_bellhollow = true;
  save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = 6 * 3600;
  await importSave(page, nav, save);

  const trial = page.locator("#world-action-act_scroll_magitek_trial");
  await expect(trial.getByRole("group", { name: /Unavailable/ }).first()).toContainText("taking market passengers across");
  await expect(page.getByRole("heading", { name: "Later this loop" })).toBeVisible();
  await nav.getByRole("button", { name: /Journal/ }).click();
  const quest = page.locator("details.journal-quest").filter({ hasText: "The Birch Bell Relay" });
  await quest.locator(".journal-quest-summary").click();
  await expect(quest).toContainText("Waiting");
  await expect(quest).toContainText("19:00 this loop");
  await expect(quest).toContainText("Fetch Poll’s three-notch contact");
  await expect(quest.getByRole("button", { name: "Show route" })).toBeEnabled();
  await expectFits(page);

  save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = 7 * 3600;
  save.loop.resources.scroll_magitek_supply = "1";
  await importSave(page, nav, save);
  await expect(page.getByRole("heading", { name: "Later this loop" })).toHaveCount(0);
  await expect(page.getByText("The market boat is tied off.", { exact: false })).toBeVisible();
  await trial.getByRole("button", { name: /^Do it — Fit the contact and test the ferry call/ }).click();
  await page.clock.runFor(36_000);
  const result = await exportSave(page, nav);
  expect(result.flags.magic_magitek_foundation_known).toBe(true);
  expect(result.loop.loopNumber).toBe(save.loop.loopNumber);
});

test("queue repeated gathering and a different drill at phone width", async ({ page }) => {
  await page.clock.install();
  const { nav, save } = await bellhollowFixture(page);
  save.loop.currentRegionId = "amulet_hollow";
  save.loop.worldState.has_sword = true;
  save.persistent.journal.topics.push("poi_hollow_spring");
  await importSave(page, nav, save);
  const water = page.locator("#world-action-act_fill_water_at_hollow_spring");
  const drill = page.locator("#world-action-act_train_swordplay");
  await water.getByRole("button", { name: /^Fill water/ }).click();
  await water.getByRole("button", { name: /^Queue 5/ }).click();
  await drill.getByRole("button", { name: /^Queue Drill/ }).click();
  const queue = page.getByRole("region", { name: "Task queue" });
  await expect(queue).toContainText("Up next · 6");
  await expect(queue.getByRole("listitem")).toHaveCount(2);
  await expectFits(page);
  await queue.getByRole("button", { name: /Remove Fill water/ }).click();
  await expect(queue).toContainText("Up next · 1");
  await page.clock.runFor(5500);
  await expect(page.locator(".task-bar .label")).toContainText("Drill with the scavenged sword");
  await expect(queue).toHaveCount(0);
  await drill.getByRole("button", { name: /^Queue 5/ }).click();
  await queue.getByRole("button", { name: "Clear queue" }).click();
  await expect(queue).toHaveCount(0);
  await expect(page.locator(".task-bar")).toBeVisible();
});

test("both nested sentry routes are usable and stealth keeps the blade", async ({ page }) => {
  await page.clock.install();
  const { nav, save } = await bellhollowFixture(page);
  save.loop.currentRegionId = "amulet_hollow";
  save.flags.known_old_campsite_sword = true;
  save.flags.skill_shadowstep_known = true;
  save.persistent.journal.topics.push("poi_hollow_west_watch");
  save.persistent.muscleMemory.lifetimeReps.rep_task_act_fight_bandit_sentry = 12;
  save.persistent.muscleMemory.lifetimeReps.rep_group_combat = 12;
  save.persistent.progress["compound:hollow_sword_and_sentry:finishes"] = 3;
  save.persistent.progress["compound:hollow_sword_and_slip:finishes"] = 3;
  await importSave(page, nav, save);
  for (const name of ["Fight sentry", "Slip past sentry"]) {
    const region = page.getByRole("region", { name: name + " sequence" });
    await expect(region.getByRole("listitem")).toHaveCount(2);
    await expect(region.getByRole("button", { name: /^Get sword/ })).toBeEnabled();
    await expect(region.getByRole("listitem").last()).toContainText(name);
  }
  await expectFits(page);
  await page.locator("#world-sequence-hollow_sword_and_slip > .task-button").click();
  await page.clock.runFor(15_000);
  const done = await exportSave(page, nav);
  expect(done.loop.worldState).toMatchObject({ has_sword: true, sentry_slipped: true, path_open: true });
});

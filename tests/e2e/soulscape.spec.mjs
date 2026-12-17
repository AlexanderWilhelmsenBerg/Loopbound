import { expect, test } from "@playwright/test";
import { dismissDialogue, start } from "./player-fixture.mjs";

test("the study keeps research actionable after the lock, and the rebuilt witness saves Kestrel", async ({ page }) => {
  const { save, nav, load } = await start(page, "girl");
  save.loop.currentRegionId = "wizard_tower_inner";
  save.flags.ritual_layout_memorized = true;
  for (const [school, tier] of Object.entries({ glyphs: 2, manaControl: 1, manaFusion: 1, transmutation: 1 })) {
    save.flags["school_" + school + "_known"] = true;
    save.flags["magic_" + school + "_foundation_known"] = true;
    save.persistent.aptitude[school].level = tier;
  }
  save.flags.magic_glyphs_tier_2_known = true;
  Object.assign(save.loop.worldState, {
    gate_open: true,
    terminal_coupling: "coupled",
    terminal_coupling_observed: true,
  });
  save.flags.terminal_lock_observed_once = true;
  save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = 5 * 3600 + 1;
  save.persistent.journal.topics.push("topic_ritual_anchor", "evidence_glyph_grammar", "evidence_candidate_screening", "knowledge_terminal_coupling_observed");
  await load(/Journal/);
  await expect(page.getByText("Shape a slate stand-in from the discarded assay plate.", { exact: true })).toBeVisible();
  await expect(page.getByText(/Reach Kestrel before the ritual locks on the next loop/)).toHaveCount(0);
  await nav.getByRole("button", { name: /World/ }).click();
  await page.getByRole("button", { name: "Vane’s study", exact: true }).click();
  await page.getByRole("button", { name: /^Cut the inlet and return into slate/ }).click();
  await page.clock.runFor(28_000);
  await expect(page.getByRole("button", { name: /^Capture the brightest pulse at the inlet/ })).toBeVisible();

  // Resume a prepared next-loop fixture, without Life or any higher theory tiers.
  save.loop.loopNumber = 3;
  save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = 2 * 3600;
  save.loop.worldState.terminal_coupling = "unresolved";
  delete save.loop.worldState.terminal_coupling_observed;
  save.loop.resources.mana = "12";
  save.flags.soulscape_readings_known = true;
  save.flags.soulscape_experiment_known = true;
  save.flags.deadline_terminal_exact_known = true;
  save.persistent.journal.topics.push("note_soulscape_readings", "note_soulscape_design", "evidence_unified_proof",
    "evidence_vane_authorization", "knowledge_terminal_coupling_exact");
  await load(/Journal/);
  await expect(page.getByText("Rebuild the witness construct before you show Vane the test.", { exact: true })).toBeVisible();
  await nav.getByRole("button", { name: /World/ }).click();
  await page.getByRole("button", { name: /^Set the witness up for Vane/ }).click();
  await page.clock.runFor(16_000);
  await page.getByRole("button", { name: /^Demonstrate the unified proof/ }).click();
  await page.getByRole("button", { name: /^Do it . Demonstrate the unified proof/ }).click();
  await page.clock.runFor(24_000);
  await dismissDialogue(page);
  await nav.getByRole("button", { name: /Journal/ }).click();
  await expect(page.getByText("You got Kestrel out of the tower in this loop.", { exact: true })).toBeVisible();
});

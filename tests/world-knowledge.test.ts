import { describe, expect, it } from "vitest";
import { D } from "../src/engine/num";
import {
  effectiveMethodTimeSec,
  generatorLearned,
} from "../src/engine/modifiers";
import { skipDialogue, veteranTestGame } from "./helpers";

describe("world knowledge becomes practical on later loops", () => {
  it("turns the Hollow sword from scavenging into a quick Get sword action", () => {
    const g = veteranTestGame();
    // The campsite is found by walking the Hollow (see exploration.test.ts);
    // this test is about what knowing where the sword lies is worth afterwards.
    g.state.flags.hollow_campsite_known = true;

    let ids = g.visibleActions().map((action) => action.id);
    expect(ids).toContain("act_scavenge_sword");
    expect(ids).not.toContain("act_get_known_sword");

    expect(g.performAction("act_scavenge_sword")).toBe(true);
    g.advanceLoop(1000);
    expect(g.state.flags.known_old_campsite_sword).toBe(true);
    expect(g.state.loop.worldState.has_sword).toBe(true);

    g.endLoop("death");
    g.beginNextLoop();
    skipDialogue(g);

    ids = g.visibleActions().map((action) => action.id);
    expect(ids).not.toContain("act_scavenge_sword");
    expect(ids).toContain("act_get_known_sword");

    const get = g.content.actions.act_get_known_sword.methods[0];
    expect(get.baseTimeCostSec).toBe(60);
    expect(g.performAction("act_get_known_sword")).toBe(true);
    g.advanceLoop(100);
    expect(g.state.loop.worldState.has_sword).toBe(true);
  });

  it("makes the first bandit-camp visit an investigation with separate clue, lore and weapon finds", () => {
    const g = veteranTestGame();
    g.state.flags.bandit_wall_cleared = true;
    g.state.loop.currentRegionId = "bandit_camp";
    g.state.loop.worldState.camp_infiltrated = true;

    expect(g.state.persistent.journal.topics).not.toContain("topic_wizard_trail");

    // Listening can teach how the bandits operate, but it cannot answer where
    // the captive went. That remains a physical clue in the command tent.
    expect(g.performAction("act_eavesdrop_camp")).toBe(true);
    g.advanceLoop(5000);
    skipDialogue(g);
    expect(g.state.persistent.journal.topics).not.toContain("topic_wizard_trail");
    expect(g.state.persistent.lore).not.toContain("lore_bandit_ledger");

    expect(g.performAction("act_search_command_tent")).toBe(true);
    g.advanceLoop(1900);
    expect(g.state.persistent.journal.topics).toContain("topic_wizard_trail");
    expect(g.state.flags.map_known_wizard_tower_outer).toBe(true);
    expect(g.state.flags.camp_grimoires_found).toBe(true);
    expect(g.state.persistent.lore).toContain("lore_bandit_ledger");
    skipDialogue(g);

    expect(g.performAction("act_search_reliquary_tent")).toBe(true);
    g.advanceLoop(1600);
    expect(g.state.persistent.journal.topics).toContain("topic_amulet_lore");
    expect(g.state.persistent.lore).toContain("lore_bandit_amulet_note");
    skipDialogue(g);

    const swordMethod = g.content.actions.act_fight_bandit_sentry.methods.find(
      (method) => method.id === "method_sword"
    )!;
    const ordinarySwordTime = effectiveMethodTimeSec(g.state, g.content, swordMethod);

    expect(g.performAction("act_search_quartermaster_tent")).toBe(true);
    g.advanceLoop(1300);
    expect(g.state.flags.camp_better_sword_known).toBe(true);
    expect(g.state.loop.worldState.has_better_sword).toBe(true);
    expect(g.state.loop.worldState.has_sword).toBe(true);
    expect(effectiveMethodTimeSec(g.state, g.content, swordMethod)).toBeLessThan(ordinarySwordTime);
    skipDialogue(g);

    g.endLoop("death");
    g.beginNextLoop();
    skipDialogue(g);
    g.state.loop.currentRegionId = "bandit_camp";

    expect(g.performAction("act_get_better_sword")).toBe(false);
    g.state.loop.worldState.camp_entry_safe = true;
    expect(g.performAction("act_infiltrate_bandit_camp")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    const ids = g.visibleActions().map((action) => action.id);
    expect(ids).not.toContain("act_search_quartermaster_tent");
    expect(ids).toContain("act_get_better_sword");
    expect(g.performAction("act_get_better_sword")).toBe(true);
    g.advanceLoop(60);
    expect(g.state.loop.worldState.has_better_sword).toBe(true);
  });

  it("does not allow construction until the character has learned that generator", () => {
    const g = veteranTestGame();
    g.state.flags.bandit_wall_cleared = true;
    g.state.loop.currentRegionId = "village_bellhollow";
    for (const id of Object.keys(g.content.resources)) {
      g.state.loop.resources[id] = D(1_000_000);
    }

    expect(generatorLearned(g.state, g.content, "gen_village_market")).toBe(false);
    expect(g.canBuyGenerator("gen_village_market")).toBe(false);

    expect(g.performAction("act_sell_herbs")).toBe(true);
    g.advanceLoop(400);
    expect(g.state.flags.generator_known_gen_village_market).toBe(true);
    expect(generatorLearned(g.state, g.content, "gen_village_market")).toBe(true);

    expect(generatorLearned(g.state, g.content, "gen_mana_well")).toBe(false);
    g.state.persistent.aptitude.evocation.level = 1;
    expect(generatorLearned(g.state, g.content, "gen_mana_well")).toBe(true);
  });
});

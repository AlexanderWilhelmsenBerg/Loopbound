import { describe, expect, it } from "vitest";
import { scrollQuests } from "../src/content/scrollQuests";
import { ALL_SCHOOLS } from "../src/model/types";
import { D } from "../src/engine/num";
import { journalQuestEntries } from "../src/ui/journalQuestView";
import { pausedScrollWork } from "../src/ui/fieldLeads";
import { skipDialogue, veteranTestGame } from "./helpers";

function fixture() {
  const g = veteranTestGame();
  Object.assign(g.state.flags, { bandit_wall_cleared: true, trail_dressing_recipe_known: true });
  g.state.loop.worldState.path_open = true;
  return g;
}

describe("A formula is not mastery", () => {
  it.each(scrollQuests)("hides the $school follow-up, even with all supplies, until the first form is mastered", ({ school, reward }) => {
    const g = fixture();
    const prefix = `scroll_${school}`;
    const action = g.content.actions[`act_${prefix}_reward`];
    const flags = g.state.flags;
    if (school === "manaFusion") {
      for (const prerequisite of ["evocation", "manaControl"] as const) {
        flags[`school_${prerequisite}_known`] = true;
        g.state.persistent.aptitude[prerequisite].level = 1;
      }
    }
    flags[`school_${school}_known`] = true;
    flags[`magic_${school}_foundation_known`] = true;
    for (const step of ["lead", "observed", "tried"]) flags[`${prefix}_${step}`] = true;
    g.state.persistent.aptitude[school].xp = D(99);
    g.state.loop.currentRegionId = reward.regionId;
    g.state.loop.resources[`${prefix}_supply`] = D(1);
    g.state.loop.worldState.scroll_transmutation_fracture_checked_this_loop = true;
    expect(g.visibleActions()).not.toContain(action);
    expect(g.methodDiscovered(action.methods[0])).toBe(false);
    expect(g.performAction(action.id, action.methods[0].id)).toBe(false);
    expect(g.state.loop.resources[`${prefix}_supply`].eq(1)).toBe(true);
    const quest = journalQuestEntries(g).side.find(q => q.id === prefix);
    expect(quest?.hint).toContain("Schools");
    expect(quest?.actionId).toBeUndefined();
    expect(JSON.stringify(pausedScrollWork(g))).not.toContain(reward.title);
    g.grantAptitudeXp(school, 10, "appliedUse");
    expect(g.state.persistent.aptitude[school].level).toBe(1);
    expect(g.visibleActions()).toContain(action);
    expect(g.methodDiscovered(action.methods[0])).toBe(true);
    expect(g.startStudy(school)).toBe(false);
  });

  it.each(ALL_SCHOOLS)("keeps advanced %s book methods secret until mastery in that school", school => {
    const g = fixture();
    g.state.flags[`school_${school}_known`] = true;
    g.state.flags[`magic_${school}_foundation_known`] = true;
    g.state.flags.camp_grimoires_found = true;
    for (const [index, id] of ["act_stolen_grimoires", "act_tower_field_library", "act_vane_master_folios"].entries()) {
      const tier = index + 3;
      const action = g.content.actions[id];
      g.state.loop.currentRegionId = action.regionId;
      const method = action.methods.find(m => m.id === `m_learn_${school}_tier_${tier}`)!;
      const aptitude = g.state.persistent.aptitude[school];
      aptitude.level = tier - 2;
      g.state.flags[`magic_${school}_tier_${tier - 1}_known`] = true;
      expect(g.methodDiscovered(method)).toBe(false);
      expect(g.performAction(id, method.id)).toBe(false);
      aptitude.level++;
      expect(g.methodAvailable(method)).toBe(true);
    }
  });

  it("requires Glyphs I before the first margin and every live trace, including an imported reading", () => {
    const g = fixture();
    Object.assign(g.state.flags, { school_glyphs_known: true, magic_glyphs_foundation_known: true });
    g.state.persistent.journal.topics.push("poi_hollow_shrine");
    const margin = "act_study_glyph_margin";
    expect(journalQuestEntries(g).side.find(q => q.id === "hollow_glyph_words")?.hint).toContain("Schools");
    expect(g.performAction(margin)).toBe(false);
    g.state.persistent.aptitude.glyphs.level = 1;
    expect(g.performAction(margin)).toBe(true);
    g.advanceLoop(450);
    g.state.persistent.aptitude.glyphs.level = 0;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.persistent.journal.topics).not.toContain("topic_glyph_margin");
    g.state.persistent.journal.topics.push("topic_glyph_margin");
    expect(g.performAction("act_watch_hollow_shrine_glyphs")).toBe(false);
    g.state.flags.glyph_shrine_trace_known = true;
    expect(g.performAction("act_test_glyph_release")).toBe(false);
    g.state.persistent.journal.topics.push("topic_glyph_release");
    expect(g.performAction("act_read_hollow_shrine_glyphs")).toBe(false);
  });

  it("does not grant a second scroll or its story on resumed or invalidated work", () => {
    for (const restore of [true, false]) {
      const g = fixture();
      const id = "act_scroll_life_reward";
      Object.assign(g.state.flags, { school_life_known: true, scroll_life_tried: true });
      g.state.persistent.aptitude.life.level = 1;
      g.state.loop.currentRegionId = "witch_clearing";
      g.state.loop.resources.scroll_life_supply = D(1);
      expect(g.performAction(id)).toBe(true);
      g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec - 1);
      g.state.persistent.aptitude.life.level = 0;
      if (restore) expect(g.importSave(g.exportSave())).toBe(true);
      g.advanceLoop(1);
      expect(g.state.loop.activeTask).toBeNull();
      expect(g.state.flags.magic_life_tier_2_known).not.toBe(true);
      expect(g.state.persistent.journal.topics).not.toContain("topic_scroll_life_reward");
      expect(g.state.loop.resources.scroll_life_supply.eq(0)).toBe(true);
    }
  });

  it("blocks an out-of-order event grant and cannot bank excess XP across a mastery boundary", () => {
    const g = fixture();
    g.state.flags.school_evocation_known = true;
    g.state.loop.currentRegionId = "village_bellhollow";
    g.content.storyEvents.push({
      id: "test_early_lesson", trigger: { type: "actionPerformed", actionId: "act_practice_watch_swordplay" },
      effects: [{ type: "setFlag", flag: "magic_evocation_tier_2_known", value: true }],
    });
    expect(g.performAction("act_practice_watch_swordplay")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.state.loop.firedEvents).toContain("test_early_lesson");
    expect(g.state.flags.magic_evocation_tier_2_known).not.toBe(true);
    // Simulate an old in-memory flag just before the first level is earned.
    g.state.flags.magic_evocation_tier_2_known = true;
    g.grantAptitudeXp("evocation", 10000, "instruction");
    expect(g.state.persistent.aptitude.evocation.level).toBe(1);
    expect(g.state.persistent.aptitude.evocation.xp.eq(0)).toBe(true);
    expect(g.startStudy("evocation")).toBe(false);
  });

  it("needs a separately learned third form and full Glyphs III to decipher the copied gate solo", () => {
    const g = fixture();
    Object.assign(g.state.flags, {
      school_glyphs_known: true, magic_glyphs_foundation_known: true,
      magic_glyphs_tier_2_known: true, camp_grimoires_found: true, tower_conversion_observed: true,
    });
    g.state.persistent.journal.topics.push("topic_wizard_trail", "topic_glyph_release");
    const finish = (id: string, method?: string) => {
      expect(g.performAction(id, method)).toBe(true);
      g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
      skipDialogue(g);
    };
    g.state.persistent.aptitude.glyphs.level = 1;
    g.grantAptitudeXp("glyphs", 1000, "appliedUse");
    expect(g.state.persistent.aptitude.glyphs.level).toBe(2);
    expect(g.startStudy("glyphs")).toBe(false);
    g.state.loop.currentRegionId = "wizard_tower_outer";
    finish("act_copy_tower_lock");
    expect(g.performAction("act_decipher_tower_lock_alone")).toBe(false);
    g.state.loop.currentRegionId = "bandit_camp";
    g.state.loop.worldState.camp_infiltrated = true;
    finish("act_stolen_grimoires", "m_learn_glyphs_tier_3");
    expect(g.canStudyNextTier("glyphs")).toBe(true);
    g.state.loop.currentRegionId = "wizard_tower_outer";
    expect(g.performAction("act_decipher_tower_lock_alone")).toBe(false);
    g.state.persistent.aptitude.glyphs.xp = D(899);
    expect(g.performAction("act_decipher_tower_lock_alone")).toBe(false);
    g.grantAptitudeXp("glyphs", 1, "dedicatedStudy");
    expect(g.state.persistent.aptitude.glyphs.level).toBe(3);
    expect(g.startStudy("glyphs")).toBe(false);
    expect(journalQuestEntries(g).main?.actionId).toBe("act_decipher_tower_lock_alone");
    finish("act_decipher_tower_lock_alone");
    expect(g.state.persistent.journal.topics).toContain("topic_tower_counterstroke_alone");
    expect(g.state.persistent.journal.topics).not.toContain("topic_tower_counterstroke");
    finish("act_crack_tower_gate_lock");
    expect(g.state.loop.worldState.gate_open).toBe(true);
    expect(g.state.flags.puzzle_tower_lock_solved).toBe(true);
  });

  it("repairs premature knowledge without losing the ability to earn the lesson again", () => {
    const g = fixture();
    Object.assign(g.state.flags, {
      school_glyphs_known: true, magic_glyphs_foundation_known: true, magic_glyphs_tier_2_known: true,
      school_evocation_known: true, magic_evocation_tier_2_known: true, scroll_evocation_tried: true,
    });
    g.state.persistent.journal.topics.push("poi_hollow_shrine", "topic_glyph_release", "topic_scroll_evocation_reward");
    g.state.persistent.progress["completedTask:act_read_hollow_shrine_glyphs"] = 1;
    g.state.persistent.aptitude.glyphs.xp = D(75);
    expect(g.importSave(g.exportSave())).toBe(true);
    skipDialogue(g);
    expect(g.state.persistent.aptitude.glyphs.xp.eq(75)).toBe(true);
    expect(g.state.flags.magic_glyphs_tier_2_known).not.toBe(true);
    g.grantAptitudeXp("glyphs", 10000, "instruction");
    expect(g.state.persistent.aptitude.glyphs.level).toBe(1);
    expect(g.startStudy("glyphs")).toBe(false);
    expect(g.performAction("act_read_hollow_shrine_glyphs")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.startStudy("glyphs")).toBe(true);
    g.stopStudy();
    g.state.loop.currentRegionId = "ridge_beacon";
    g.grantAptitudeXp("evocation", 10000, "instruction");
    expect(g.startStudy("evocation")).toBe(false);
    g.state.loop.resources.scroll_evocation_supply = D(1);
    expect(g.performAction("act_scroll_evocation_reward")).toBe(true);
  });
});

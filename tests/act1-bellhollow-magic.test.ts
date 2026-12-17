import { describe, expect, it } from "vitest";
import { magicInstabilityCue } from "../src/engine/magicInstability";
import { D } from "../src/engine/num";
import { skipDialogue, veteranTestGame } from "./helpers";

const birch = "act_follow_maren_to_fallen_birch";
const repair = "act_practice_first_shrine_glyph";
const trace = "act_watch_hollow_shrine_glyphs";
const margin = "act_study_glyph_margin";
const release = "act_test_glyph_release";
const rinse = "act_clean_hollow_shrine_glyphs";
const read = "act_read_hollow_shrine_glyphs";

function fixture() {
  const g = veteranTestGame();
  g.state.flags.bandit_wall_cleared = true;
  return g;
}

type Game = ReturnType<typeof fixture>;

function finish(g: Game, id: string, method?: string) {
  expect(g.performAction(id, method), id).toBe(true);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
  skipDialogue(g);
}

function nextLoop(g: Game) {
  if (!g.state.loop.ended) g.voluntaryReset();
  g.beginNextLoop();
  skipDialogue(g);
}

describe("Bellhollow's hidden magic", () => {
  it("stops a running exercise as soon as Glyphs I is learned and waits for the shrine lesson", () => {
    const g = fixture();
    g.state.flags.magic_glyphs_foundation_known = true;
    finish(g, repair);
    nextLoop(g);
    const apt = g.state.persistent.aptitude.glyphs;
    // One more survived pulse suffices for I. A long tick cannot begin II.
    apt.xp = D(99);
    expect(g.startStudy("glyphs")).toBe(true);
    const studying = { ...g.state.loop.activeTask! };
    g.advanceLoop(3600);
    expect(apt.level).toBe(1);
    expect(apt.xp.eq(0)).toBe(true);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.inLoopClockSec).toBe(900);
    expect(g.startStudy("glyphs")).toBe(false);
    g.grantAptitudeXp("glyphs", 200, "appliedUse");
    expect(apt.xp.eq(0)).toBe(true);
    g.state.loop.activeTask = studying; // A save taken on the old study screen.
    g.state.loop.worldState["engine:magicPracticeTime:glyphs"] = 899;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.worldState["engine:magicPracticeTime:glyphs"]).toBeUndefined();
    nextLoop(g);
    finish(g, margin);
    finish(g, trace);
    expect(g.startStudy("glyphs")).toBe(false);
    nextLoop(g);
    finish(g, release);
    expect(g.startStudy("glyphs")).toBe(false);
    nextLoop(g);
    finish(g, read);
    expect(g.startStudy("glyphs")).toBe(true);
  });

  it.each(["intro", "trial", "reward"])("stops an older in-flight Life %s that predates the commission", (stage) => {
    const g = fixture();
    const id = `act_scroll_life_${stage}`;
    g.state.flags.trail_dressing_recipe_known = true;
    g.state.loop.currentRegionId = g.content.actions[id].regionId;
    if (stage !== "intro") {
      g.state.flags.scroll_life_lead = true;
      g.state.flags.scroll_life_observed = true;
      g.state.loop.resources.scroll_life_supply = D(1);
    }
    if (stage === "reward") {
      g.state.flags.scroll_life_tried = true;
      g.state.flags.school_life_known = true;
      g.state.persistent.aptitude.life.level = 1;
    }
    expect(g.performAction(id)).toBe(true);
    const remaining = g.state.loop.activeTask!.remainingLoopSec;
    g.advanceLoop(remaining - 1);
    delete g.state.flags.trail_dressing_recipe_known;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.activeTask).toBeNull();
    g.advanceLoop(1);
    expect(g.state.loop.resources.scroll_life_supply.eq(0)).toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain(`topic_scroll_life_${stage}`);
    expect(g.state.flags.magic_life_tier_2_known).not.toBe(true);
    if (stage !== "reward") expect(g.state.flags.school_life_known).not.toBe(true);
  });

  it("finishes a previous tier's interrupted exercise when fieldwork reaches the tier boundary", () => {
    const g = fixture();
    g.state.flags.school_glyphs_known = true;
    expect(g.startStudy("glyphs")).toBe(true);
    g.advanceLoop(899); g.stopStudy();
    g.grantAptitudeXp("glyphs", 100, "appliedUse");
    g.state.flags.magic_glyphs_tier_2_known = true;
    expect(g.startStudy("glyphs")).toBe(true);
    g.advanceLoop(1);
    expect(g.state.persistent.aptitude.glyphs.xp.eq(0)).toBe(true);
    expect(magicInstabilityCue(g.state)).toBeNull();
  });

  it("preserves an old Life formula and Aptitude while requiring Maren’s commission to use them", () => {
    const g = fixture();
    g.state.loop.currentRegionId = "village_bellhollow";
    const lead = "act_scroll_life_intro";
    expect(g.visibleActions().map(a => a.id)).not.toContain(lead);
    expect(g.performAction(lead)).toBe(false);
    g.state.flags.school_life_known = true;
    g.state.flags.magic_life_tier_2_known = true;
    g.state.persistent.aptitude.life.level = 1;
    g.state.persistent.aptitude.life.xp = D(16);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.schoolDiscovered("life")).toBe(true);
    expect(g.schoolUnlocked("life")).toBe(false);
    expect(g.startStudy("life")).toBe(false);
    expect(g.performAction("act_tend_commons_garden")).toBe(false);
    finish(g, "act_maren_request_wild_herbs");
    expect(g.performAction(lead)).toBe(false);
    g.state.loop.currentRegionId = "witch_clearing";
    g.state.flags.scroll_life_observed = true;
    g.state.loop.resources.scroll_life_supply = D(1);
    expect(g.performAction("act_scroll_life_trial")).toBe(false);
    expect(g.state.persistent.aptitude.life.xp.eq(16)).toBe(true);
    expect(g.state.flags.school_life_known).toBe(true);
  });

  it("lets gold buy provisions without buying an audience, practical knowledge or Aptitude", () => {
    const g = fixture();
    g.state.loop.currentRegionId = "village_bellhollow";
    g.state.loop.resources.gold = D(100);
    for (const oldLesson of ["act_lecture_glyphs", "act_lecture_life", "act_visit_tinker"]) {
      expect(g.visibleActions().map((action) => action.id)).not.toContain(oldLesson);
      expect(g.performAction(oldLesson)).toBe(false);
    }
    expect(g.startStudy("glyphs")).toBe(false);
    finish(g, "act_buy_travel_provisions");
    expect(g.state.loop.resources.food_ration.eq(2)).toBe(true);
    expect(g.state.loop.resources.gold.eq(96)).toBe(true);
    expect(g.state.persistent.aptitude.glyphs.xp.eq(0)).toBe(true);
    expect(g.state.flags.magic_cabinet_seen).not.toBe(true);
  });

  it("remembers the stretch of bank already searched across a reset", () => {
    const g = fixture();
    g.state.flags.mycology_curriculum_known = true;
    expect(g.performAction(birch)).toBe(true);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBe(1200);
    g.advanceLoop(480);
    expect(g.state.persistent.progress.work_maren_fallen_birch).toBeCloseTo(40);
    expect(g.state.persistent.journal.topics).not.toContain("poi_hollow_herb_banks");
    nextLoop(g);

    expect(g.performAction(birch)).toBe(true);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBeCloseTo(720);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.state.persistent.journal.topics).toContain("poi_hollow_herb_banks");
  });

  it("keeps a witnessed repair when pushing the same body too far kills the next working", () => {
    const g = fixture();
    g.state.flags.magic_glyphs_foundation_known = true;
    finish(g, repair, "m_try_shrine_repair");
    expect(g.state.flags.school_glyphs_known).toBe(true);
    expect(magicInstabilityCue(g.state)).toBe("lingering");
    expect(g.performAction(margin)).toBe(false);
    g.grantAptitudeXp("glyphs", 100, "appliedUse");
    finish(g, margin);
    finish(g, trace);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.flags.glyph_shrine_trace_known).not.toBe(true);
    expect(g.state.persistent.journal.topics).toContain("knowledge_magic_recoil");
    nextLoop(g);

    expect(magicInstabilityCue(g.state)).toBeNull();
    expect(g.state.flags.school_glyphs_known).toBe(true);
    finish(g, trace);
    expect(g.state.flags.glyph_shrine_trace_known).toBe(true);
  });

  it("carries partial reading and keeps each live working on a restored edge", () => {
    const g = fixture();
    g.state.flags.magic_glyphs_foundation_known = true;
    g.state.flags.school_glyphs_known = true;
    g.state.persistent.aptitude.glyphs.level = 1;
    g.state.persistent.journal.topics.push("poi_hollow_shrine");
    expect(g.performAction(margin)).toBe(true);
    const duration = g.state.loop.activeTask!.remainingLoopSec;
    g.advanceLoop(duration / 2);
    nextLoop(g);
    expect(g.performAction(margin)).toBe(true);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBeCloseTo(duration / 2);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    const number = g.state.loop.loopNumber;
    finish(g, trace);
    expect(g.state.loop.worldState.glyph_shrine_edge_spent).toBe(true);
    expect(g.performAction(read)).toBe(false);
    g.state.loop.resources.water_portion = D(1);
    expect(g.performAction(rinse)).toBe(false);
    expect(g.performAction(release)).toBe(false);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.performAction(release)).toBe(false);
    nextLoop(g);
    finish(g, release);
    expect(g.performAction(read)).toBe(false);
    nextLoop(g);
    finish(g, read);
    expect(g.state.flags.magic_glyphs_tier_2_known).toBe(true);
    expect(g.state.loop.loopNumber).toBe(number + 2);
  });

  it.each([false, true])("preserves the old tower solution on import with the loop ended = %s", (ended) => {
    const g = fixture();
    g.state.loop.currentRegionId = "wizard_tower_outer";
    g.state.persistent.aptitude.glyphs.level = 2;
    g.state.flags.puzzle_tower_lock_solved = true;
    if (ended) g.voluntaryReset();
    expect(g.importSave(g.exportSave())).toBe(true);
    if (ended) {
      nextLoop(g);
      g.state.loop.currentRegionId = "wizard_tower_outer";
    }
    expect(g.state.loop.worldState.gate_open).not.toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain("topic_tower_counterstroke");
    expect(g.performAction("act_crack_tower_gate_lock")).toBe(true);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBeLessThanOrEqual(15);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.state.loop.worldState.gate_open).toBe(true);
  });

  it("requires the new evidence before an unfinished legacy lock can give access", () => {
    const g = fixture();
    g.state.loop.currentRegionId = "wizard_tower_outer";
    g.state.persistent.aptitude.glyphs.level = 2;
    g.state.flags.tower_counterstroke_known = true;
    expect(g.performAction("act_crack_tower_gate_lock")).toBe(true);
    delete g.state.flags.tower_counterstroke_known;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.performAction("act_crack_tower_gate_lock")).toBe(false);
    expect(g.performAction("act_copy_tower_lock")).toBe(true);
  });
});

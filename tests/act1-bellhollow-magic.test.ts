import { describe, expect, it } from "vitest";
import { magicInstabilityCue } from "../src/engine/magicInstability";
import { D } from "../src/engine/num";
import { skipDialogue, veteranTestGame } from "./helpers";

const birch = "act_follow_maren_to_fallen_birch";
const repair = "act_practice_first_shrine_glyph";
const trace = "act_watch_hollow_shrine_glyphs";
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
    finish(g, trace);
    expect(g.startStudy("glyphs")).toBe(false);
    g.state.loop.resources.water_portion = D(1);
    finish(g, rinse); finish(g, read);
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

  it("can test the worn shrine again in the same loop after washing it", () => {
    const g = fixture();
    g.state.flags.magic_glyphs_foundation_known = true;
    g.state.flags.school_glyphs_known = true;
    g.state.persistent.aptitude.glyphs.level = 1;
    g.state.persistent.journal.topics.push("poi_hollow_shrine");
    const number = g.state.loop.loopNumber;
    finish(g, trace);
    expect(g.performAction(read)).toBe(false);
    expect(g.performAction(rinse)).toBe(false);
    g.state.loop.resources.water_portion = D(1);
    finish(g, rinse);
    expect(g.state.loop.resources.water_portion.eq(0)).toBe(true);
    finish(g, read);
    expect(g.state.flags.magic_glyphs_tier_2_known).toBe(true);
    expect(g.state.loop.loopNumber).toBe(number);
  });
});

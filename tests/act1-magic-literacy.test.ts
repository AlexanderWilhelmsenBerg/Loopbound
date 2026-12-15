import { describe, expect, it } from "vitest";
import { ALL_SCHOOLS } from "../src/model/types";
import { D } from "../src/engine/num";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";
import { skipDialogue, veteranTestGame } from "./helpers";

function fixture() {
  const g = veteranTestGame(); g.state.loop.currentRegionId = "village_bellhollow";
  g.state.flags.bandit_wall_cleared = true;
  g.state.flags.sema_commission_known = true;
  return g;
}
function finish(g: ReturnType<typeof fixture>, action: string, method?: string) {
  expect(g.performAction(action, method)).toBe(true);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec); skipDialogue(g);
}
function open(g: ReturnType<typeof fixture>, withReferences = true) {
  g.state.loop.resources.sema_archive_key = D(1);
  finish(g, "act_rare_magic_shelf", "m_open_magic_cabinet");
  if (withReferences) {
    finish(g, "act_read_magic_foundation_glyphs");
    g.state.flags.magic_reference_scrolls_seen = true;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.flags.magic_reference_sources_legacy).toBe(true);
  }
}

describe("Act-1 cabinet literacy and source ladder", () => {
  it("keeps an old catalogue's unfinished Life primer on hold until Maren's dressing is learned", () => {
    const g = fixture();
    open(g);
    const primer = "act_read_magic_foundation_life";
    expect(g.visibleActions().map(action => action.id)).not.toContain(primer);
    expect(g.performAction(primer)).toBe(false);
    g.state.flags.trail_dressing_recipe_known = true;
    g.state.persistent.progress.work_magic_foundation_life = 99;
    expect(g.performAction(primer)).toBe(true);
    delete g.state.flags.trail_dressing_recipe_known;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.persistent.progress.work_magic_foundation_life).toBe(99);
    expect(g.state.flags.magic_life_foundation_known).not.toBe(true);
    g.state.flags.trail_dressing_recipe_known = true;
    finish(g, primer);
    expect(g.state.flags.magic_life_foundation_known).toBe(true);
    expect(g.startStudy("life")).toBe(false);
  });

  it("requires the physical key to discover exactly one scroll without awarding comprehension", () => {
    const g = fixture();
    expect(g.visibleActions().some((a) => a.id.startsWith("act_read_magic_foundation_"))).toBe(false);
    expect(g.performAction("act_rare_magic_shelf", "m_open_magic_cabinet")).toBe(false);
    open(g, false);
    expect(g.content.actions.act_rare_magic_shelf.methods.map(m => m.id)).toEqual(["m_open_magic_cabinet"]);
    expect(g.visibleActions().filter(a => a.id.startsWith("act_read_magic_foundation_")).map(a => a.id))
      .toEqual(["act_read_magic_foundation_glyphs"]);
    expect(g.performAction("act_find_sema_reference_scrolls")).toBe(false);
    expect(g.state.flags.magic_cabinet_seen).toBe(true);
    expect(g.state.loop.worldState.magic_cabinet_open).toBe(true);
    for (const id of ALL_SCHOOLS) {
      expect(g.schoolDiscovered(id)).toBe(id === "glyphs");
      expect(g.schoolUnlocked(id)).toBe(false);
      expect(g.state.flags[`magic_${id}_foundation_known`]).not.toBe(true);
      expect(g.state.persistent.aptitude[id].level).toBe(0);
      expect(g.state.persistent.aptitude[id].xp.eq(0)).toBe(true);
    }
    expect(g.state.loop.repsThisLoop).toEqual({});
  });

  it("points new saves toward scroll journeys without offering the legacy table", () => {
    const g = fixture(); open(g, false);
    finish(g, "act_read_magic_foundation_glyphs");
    finish(g, "act_find_sema_reference_scrolls");
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.flags.magic_reference_sources_legacy).not.toBe(true);
    expect(g.visibleActions().some(a => a.id === "act_sema_reference_scrolls")).toBe(false);
    expect(g.performAction("act_read_magic_foundation_evocation")).toBe(false);
    expect(g.visibleActions().some(a => a.id === "act_scroll_evocation_intro")).toBe(true);
  });

  it("validates name discovery separately from practical access and preserves legacy defaults", () => {
    const g = fixture();
    expect(g.schoolDiscovered("evocation")).toBe(false);
    const content = cloneContent(g.content);
    content.schools.evocation.nameKnownIf = [];
    expect(() => validateEditableContent(content)).toThrow(/nameKnownIf/);
    delete g.content.schools.evocation.nameKnownIf;
    expect(g.schoolDiscovered("evocation")).toBe(false);
    g.state.flags.school_evocation_known = true;
    expect(g.schoolDiscovered("evocation")).toBe(true);
  });

  it.each(ALL_SCHOOLS)("teaches %s foundations without an Aptitude prerequisite or XP reward", (school) => {
    const g = fixture(); open(g, school !== "glyphs");
    if (school === "life") g.state.flags.trail_dressing_recipe_known = true;
    const id = `act_read_magic_foundation_${school}`;
    for (let i = 0; i < (school === "glyphs" ? 1 : 4); i++) finish(g, id);
    expect(g.state.persistent.progress[`work_magic_foundation_${school}`]).toBe(100);
    expect(g.state.flags[`magic_${school}_foundation_known`]).toBe(true);
    expect(g.state.persistent.aptitude[school].level).toBe(0);
    expect(g.state.persistent.aptitude[school].xp.eq(0)).toBe(true);
    expect(g.state.loop.repsThisLoop).toEqual({});
    expect(g.performAction(id)).toBe(false);
  });

  it("retains cancelled comprehension across reset while requiring new physical access", () => {
    const g = fixture(); open(g);
    expect(g.performAction("act_read_magic_foundation_evocation")).toBe(true);
    g.advanceLoop(450); g.cancelTask();
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.persistent.progress.work_magic_foundation_evocation).toBeCloseTo(12.5);
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    g.state.loop.currentRegionId = "village_bellhollow";
    expect(g.visibleActions().map((a) => a.id)).toContain("act_read_magic_foundation_evocation");
    expect(g.performAction("act_read_magic_foundation_evocation")).toBe(false);
    expect(g.state.persistent.progress.work_magic_foundation_evocation).toBeCloseTo(12.5);
    g.state.loop.resources.sema_archive_key = D(1);
    expect(g.performAction("act_read_magic_foundation_evocation")).toBe(false);
    finish(g, "act_rare_magic_shelf", "m_open_magic_cabinet");
    expect(g.performAction("act_read_magic_foundation_evocation")).toBe(true);
  });

  it("checks current physical access for the old annotations without turning them into lessons", () => {
    const g = fixture(); g.state.flags.magic_evocation_foundation_known = true;
    g.state.flags.magic_reference_scrolls_seen = true;
    g.state.flags.magic_reference_sources_legacy = true;
    expect(g.performAction("act_sema_reference_scrolls")).toBe(false);
    g.state.loop.resources.sema_archive_key = D(1);
    expect(g.performAction("act_sema_reference_scrolls")).toBe(false);
    finish(g, "act_rare_magic_shelf", "m_open_magic_cabinet");
    expect(g.performAction("act_sema_reference_scrolls", "m_learn_evocation_tier_1")).toBe(false);
    g.state.loop.resources.sema_archive_key = D(0);
    expect(g.performAction("act_sema_reference_scrolls")).toBe(false);
  });

  it("keeps a previously earned catalogue on import without inventing physical access", () => {
    const g = fixture(); g.state.flags.magic_cabinet_seen = true;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.schoolDiscovered("evocation")).toBe(true);
    expect(g.performAction("act_read_magic_foundation_evocation")).toBe(false);
    expect(g.state.loop.resources.sema_archive_key.eq(0)).toBe(true);
    expect(g.state.flags.magic_evocation_foundation_known).not.toBe(true);
    const modern = fixture(); open(modern, false);
    expect(modern.importSave(modern.exportSave())).toBe(true);
    expect(modern.schoolDiscovered("evocation")).toBe(false);
  });

  it("never lets old surveys mint literacy or a physical cabinet key", () => {
    const g = fixture(); g.state.persistent.progress.explore_village_bellhollow = 100;
    g.state.persistent.progress.explore_amulet_hollow = 100;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.resources.sema_archive_key.eq(0)).toBe(true);
    for (const id of ALL_SCHOOLS) expect(g.state.flags[`magic_${id}_foundation_known`]).not.toBe(true);
  });

  it("points old catalogue owners toward Transmutation fieldwork without minting a new formula", () => {
    const g = fixture();
    const approach = g.content.storyEvents.find((e) => e.id === "evt_tower_approach")!;
    expect(approach.effects.some((e) => e.type === "grantAptitudeXp" || (e.type === "setFlag" && e.flag === "school_transmutation_known"))).toBe(false);
    expect(g.performAction("act_sema_reference_scrolls", "m_learn_transmutation_tier_1")).toBe(false);
    open(g);
    for (let i = 0; i < 4; i++) finish(g, "act_read_magic_foundation_transmutation");
    finish(g, "act_sema_reference_scrolls", "m_read_sema_old_annotations");
    expect(g.state.persistent.journal.topics).toContain("topic_sema_reading_table_leads");
    expect(g.state.flags.school_transmutation_known).not.toBe(true);
    expect(g.state.persistent.aptitude.transmutation.level).toBe(0);
    expect(g.startStudy("transmutation")).toBe(false);
    expect(g.visibleActions().some((action) => action.id === "act_scroll_transmutation_intro")).toBe(true);
  });

  it("keeps legitimate old formula, Aptitude and practice without manufacturing new access", () => {
    const g = fixture(); g.state.flags.school_evocation_known = true;
    g.grantAptitudeXp("evocation", 100, "instruction");
    g.state.flags.magic_evocation_tier_2_known = true;
    g.grantAptitudeXp("evocation", 1_000, "instruction");
    const level = g.state.persistent.aptitude.evocation.level;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.persistent.aptitude.evocation.level).toBe(level);
    expect(level).toBe(2);
    expect(g.startStudy("evocation")).toBe(false);
    expect(g.state.persistent.aptitude.evocation.xp.eq(0)).toBe(true);
    expect(g.state.flags.magic_evocation_foundation_known).not.toBe(true);
    expect(g.state.loop.resources.sema_archive_key.eq(0)).toBe(true);
  });

  it("requires a successful applied repair after reading to start Glyphs practice", () => {
    const g = fixture();
    open(g, false);
    finish(g, "act_read_magic_foundation_glyphs");
    expect(g.schoolDiscovered("glyphs")).toBe(true);
    expect(g.startStudy("glyphs")).toBe(false);
    expect(g.state.persistent.aptitude.glyphs.xp.eq(0)).toBe(true);
    expect(g.performAction("act_practice_first_shrine_glyph")).toBe(false);
    g.state.loop.currentRegionId = "amulet_hollow";
    expect(g.state.persistent.journal.topics).not.toContain("poi_hollow_shrine");
    finish(g, "act_practice_first_shrine_glyph");
    expect(g.state.persistent.journal.topics).toContain("poi_hollow_shrine");
    expect(g.state.persistent.journal.topics).toContain("topic_glyph_first_repair");
    expect(g.state.persistent.aptitude.glyphs.level).toBe(0);
    expect(g.state.persistent.aptitude.glyphs.xp.gt(0)).toBe(true);
    expect(g.startStudy("glyphs")).toBe(true);
  });
});

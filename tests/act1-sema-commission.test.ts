import { describe, expect, it } from "vitest";
import { D } from "../src/engine/num";
import { getSkillCompetence, setSkillCompetence } from "../src/engine/skills";
import { skipDialogue, veteranTestGame } from "./helpers";

function fixture() {
  const g = veteranTestGame();
  g.state.flags.bandit_wall_cleared = true;
  g.state.flags.tracked_first_animal = true;
  g.state.persistent.journal.topics.push("poi_hollow_herb_banks");
  setSkillCompetence(g.state, "mycology", 5); setSkillCompetence(g.state, "hunting", 5);
  g.state.loop.worldState.has_sword = true;
  return g;
}
function finish(g: ReturnType<typeof fixture>, id: string, method?: string) {
  expect(g.performAction(id, method)).toBe(true);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec); skipDialogue(g);
}
const amount = (g: ReturnType<typeof fixture>, id: string) => g.state.loop.resources[id]?.toNumber() ?? 0;

describe("Sema's physical commission", () => {
  it("lets Maren's landmark lead to a physical search without completing a general survey", () => {
    const g = fixture();
    g.state.persistent.journal.topics = [];
    expect(g.performAction("act_follow_maren_to_fallen_birch")).toBe(false);
    g.state.loop.currentRegionId = "village_bellhollow";
    finish(g, "act_learn_mycology_from_maren");
    g.state.loop.currentRegionId = "amulet_hollow";
    expect(g.state.persistent.journal.topics).not.toContain("poi_hollow_herb_banks");
    finish(g, "act_follow_maren_to_fallen_birch");
    expect(g.state.persistent.journal.topics).toContain("poi_hollow_herb_banks");
    expect(g.state.persistent.progress.explore_amulet_hollow ?? 0).toBe(0);
    expect(g.performAction("act_follow_maren_to_fallen_birch")).toBe(false);
  });

  it("learns the fatal specimen only once the bite kills you, and carries the lesson into another loop", () => {
    const g = fixture();
    g.state.flags.sema_commission_known = true;
    const before = getSkillCompetence(g.state, "mycology");
    expect(g.performAction("act_identify_sema_inkcap")).toBe(false);
    expect(g.performAction("act_taste_unknown_fungus")).toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain("topic_hollow_dark_ring");
    g.cancelTask(); expect(g.state.loop.activeTask).not.toBeNull();
    g.advanceLoop(5);
    expect(g.state.persistent.journal.topics).not.toContain("topic_hollow_dark_ring");
    g.advanceLoop(5);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.persistent.journal.topics).toContain("topic_hollow_dark_ring");
    expect(getSkillCompetence(g.state, "mycology")).toBeGreaterThan(before);
    expect(g.state.flags.silver_gill_inkcap_identified).not.toBe(true);
    expect(amount(g, "inkcap_sample")).toBe(0);
    g.beginNextLoop(); skipDialogue(g);
    expect(g.state.persistent.journal.topics).toContain("topic_hollow_dark_ring");
    finish(g, "act_identify_sema_inkcap");
    expect(g.state.flags.silver_gill_inkcap_identified).toBe(true);
    expect(amount(g, "inkcap_sample")).toBe(0);
    finish(g, "act_gather_sema_inkcap");
    expect(amount(g, "inkcap_sample")).toBe(1);
  });

  it("does not farm skill by repeating a known fatal bite", () => {
    const g = fixture();
    finish(g, "act_taste_unknown_fungus");
    g.beginNextLoop(); skipDialogue(g);
    const known = getSkillCompetence(g.state, "mycology");
    finish(g, "act_taste_unknown_fungus");
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(getSkillCompetence(g.state, "mycology")).toBe(known);
    expect(g.state.persistent.journal.topics.filter((id) => id === "topic_hollow_dark_ring")).toHaveLength(1);
  });

  it("keeps old generic warnings without turning them into firsthand species knowledge", () => {
    const g = fixture();
    g.state.flags.sema_commission_known = true;
    g.state.persistent.journal.topics.push("topic_unknown_fungus_poison");
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.persistent.journal.topics).toContain("topic_unknown_fungus_poison");
    expect(g.performAction("act_identify_sema_inkcap")).toBe(false);
  });

  it("learns edible lanterncaps through tasting and gathers directly next loop", () => {
    const g = fixture();
    expect(g.performAction("act_gather_hollow_lanterncap")).toBe(false);
    finish(g, "act_taste_hollow_lanterncap");
    expect(amount(g, "hollow_lanterncap")).toBe(1);
    expect(g.state.persistent.journal.topics).toContain("topic_hollow_lanterncap");
    expect(g.performAction("act_gather_hollow_lanterncap")).toBe(false);
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    expect(amount(g, "hollow_lanterncap")).toBe(0);
    expect(g.performAction("act_taste_hollow_lanterncap")).toBe(false);
    finish(g, "act_gather_hollow_lanterncap");
    expect(amount(g, "hollow_lanterncap")).toBe(1);
  });

  it("requires the fresh inkcap, not another plant, tusks, or remembered approval", () => {
    const g = fixture(); g.state.loop.currentRegionId = "village_bellhollow";
    finish(g, "act_ask_sema_about_archive");
    g.state.loop.resources.herbs = D(100);
    g.state.loop.resources.intact_boar_tusk_pair = D(1);
    expect(g.performAction("act_deliver_sema_materials")).toBe(false);
    g.state.loop.resources.inkcap_sample = D(1);
    finish(g, "act_deliver_sema_materials");
    expect(amount(g, "sema_archive_key")).toBe(1);
    expect(amount(g, "inkcap_sample")).toBe(0);
    expect(amount(g, "intact_boar_tusk_pair")).toBe(1);
  });

  it("rejects the dimpled cap and teaches a nonfatal comparison without granting cabinet access", () => {
    const g = fixture();
    finish(g, "act_taste_hollow_lanterncap");
    g.state.loop.currentRegionId = "village_bellhollow";
    finish(g, "act_ask_sema_about_archive");
    finish(g, "act_learn_mycology_from_maren");
    finish(g, "act_show_sema_lanterncap");
    expect(g.state.persistent.journal.topics).toContain("topic_sema_rejected_cap");
    expect(amount(g, "hollow_lanterncap")).toBe(1);
    expect(amount(g, "sema_archive_key")).toBe(0);
    expect(g.performAction("act_rare_magic_shelf")).toBe(false);
    expect(g.performAction("act_deliver_sema_materials")).toBe(false);

    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    const health = g.state.loop.health;
    finish(g, "act_identify_sema_inkcap", "m_compare_sema_inkcap");
    expect(g.state.loop.health).toBe(health);
    expect(g.state.persistent.journal.topics).not.toContain("topic_hollow_dark_ring");
    finish(g, "act_gather_sema_inkcap");
    expect(amount(g, "inkcap_sample")).toBe(1);
  });

  it("lets a later question build on the repair the protagonist actually performed", () => {
    const g = fixture();
    g.state.flags.map_known_village_bellhollow = true;
    finish(g, "act_taste_hollow_lanterncap");
    g.state.loop.currentRegionId = "village_bellhollow";
    finish(g, "act_ask_sema_about_archive");
    finish(g, "act_learn_mycology_from_maren");
    finish(g, "act_show_sema_lanterncap");
    expect(g.state.loop.journalGainedThisLoop).toContain("topic_sema_rejected_cap");

    g.state.loop.currentRegionId = "amulet_hollow";
    finish(g, "act_identify_sema_inkcap", "m_compare_sema_inkcap");
    finish(g, "act_gather_sema_inkcap");
    g.state.loop.currentRegionId = "village_bellhollow";
    finish(g, "act_deliver_sema_materials");
    expect(g.state.loop.log.some(entry => entry.text === "What can I try on my own once I've copied it?")).toBe(true);
    expect(g.state.loop.log.some(entry => entry.text.includes("Is this the stain"))).toBe(false);
    expect(amount(g, "sema_archive_key")).toBe(1);
    finish(g, "act_rare_magic_shelf", "m_open_magic_cabinet");
    finish(g, "act_read_magic_foundation_glyphs");
    g.state.loop.currentRegionId = "amulet_hollow";
    finish(g, "act_practice_first_shrine_glyph");
    expect(g.state.loop.journalGainedThisLoop).toContain("topic_glyph_first_repair");

    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    expect(g.importSave(g.exportSave())).toBe(true);
    finish(g, "act_gather_sema_inkcap");
    expect(g.travelTo("village_bellhollow")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    finish(g, "act_deliver_sema_materials");
    expect(g.state.loop.log).toContainEqual(expect.objectContaining({
      speaker: "You", text: expect.stringContaining("The chip held when I lifted my hand."),
    }));
    expect(g.state.loop.log).toContainEqual(expect.objectContaining({
      speaker: "Old Sema", text: expect.stringContaining("If the pull comes with you"),
    }));
    expect(g.state.loop.log.some(entry => entry.text.includes("Is this the stain"))).toBe(false);
    expect(amount(g, "inkcap_sample")).toBe(0);
    expect(amount(g, "sema_archive_key")).toBe(1);
    expect(g.state.loop.worldState.magic_cabinet_open).not.toBe(true);
  });

  it("does not let an old complete survey identify the new specimen", () => {
    const g = fixture(); g.state.flags.sema_commission_known = true;
    g.state.persistent.progress.explore_amulet_hollow = 100;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.flags.silver_gill_inkcap_identified).not.toBe(true);
    expect(g.performAction("act_gather_sema_inkcap")).toBe(false);
  });

  it("requires taught extraction and a physical carcass for intact tusks", () => {
    const g = fixture();
    expect(g.performAction("act_extract_boar_tusks", "m_extract_boar_tusks_carefully")).toBe(false);
    finish(g, "act_hunt_boar", "m_hunt_boar_prepared");
    expect(amount(g, "boar_carcass")).toBe(1);
    expect(g.performAction("act_extract_boar_tusks", "m_extract_boar_tusks_carefully")).toBe(false);
    finish(g, "act_extract_boar_tusks", "m_force_boar_tusks");
    expect(amount(g, "boar_carcass")).toBe(0);
    expect(amount(g, "ruined_boar_tusks")).toBe(1);
    expect(amount(g, "intact_boar_tusk_pair")).toBe(0);
    g.state.flags.field_dressing_known = true;
    expect(g.performAction("act_extract_boar_tusks", "m_extract_boar_tusks_carefully")).toBe(false);
  });

  it("delivers earned physical materials and resets them while retaining legitimate learning", () => {
    const g = fixture(); g.state.flags.sema_commission_known = true;
    g.state.flags.field_dressing_known = true;
    g.state.persistent.journal.topics.push("topic_hollow_dark_ring");
    finish(g, "act_identify_sema_inkcap");
    finish(g, "act_gather_sema_inkcap"); finish(g, "act_hunt_boar", "m_hunt_boar_prepared");
    finish(g, "act_extract_boar_tusks", "m_extract_boar_tusks_carefully");
    expect(amount(g, "intact_boar_tusk_pair")).toBe(1);
    g.state.loop.currentRegionId = "village_bellhollow";
    const competence = g.state.persistent.progress["skill:hunting:competence"];
    finish(g, "act_deliver_sema_materials");
    expect(amount(g, "sema_archive_key")).toBe(1);
    expect(amount(g, "inkcap_sample")).toBe(0); expect(amount(g, "intact_boar_tusk_pair")).toBe(1);
    expect(g.state.persistent.progress["skill:hunting:competence"]).toBe(competence);
    expect(g.performAction("act_deliver_sema_materials")).toBe(false);
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    for (const id of ["sema_archive_key", "boar_carcass", "inkcap_sample", "intact_boar_tusk_pair"]) expect(amount(g, id)).toBe(0);
    expect(g.state.flags.field_dressing_known).toBe(true);
    expect(g.state.flags.silver_gill_inkcap_identified).toBe(true);
    expect(g.state.loop.worldState.sema_commission_delivered).not.toBe(true);
    finish(g, "act_gather_sema_inkcap"); expect(amount(g, "inkcap_sample")).toBe(1);
  });

  it("can trade intact tusks as a separate Toren quest, but won't take broken ones", () => {
    const g = fixture(); g.state.loop.currentRegionId = "village_bellhollow";
    g.state.flags.field_dressing_known = true;
    // Avoid routine consumption affecting the stock count.
    g.state.loop.resources.ruined_boar_tusks = D(1);
    expect(g.performAction("act_trade_toren_boar_tusks")).toBe(false);
    g.state.loop.resources.intact_boar_tusk_pair = D(1);
    finish(g, "act_trade_toren_boar_tusks");
    expect(amount(g, "intact_boar_tusk_pair")).toBe(0);
    expect(amount(g, "food_ration")).toBe(2);
    expect(amount(g, "sema_archive_key")).toBe(0);
  });

  it("never grants a carcass for a fatal reckless hunt", () => {
    const g = fixture(); finish(g, "act_hunt_boar", "m_charge_boar");
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(amount(g, "boar_carcass")).toBe(0);
    expect(g.state.loop.inLoopClockSec).toBeCloseTo(2000);
    expect(g.state.persistent.journal.topics).toContain("topic_hollow_boar_charge");
  });

  it("withholds delivery rewards at a fatal completion tie", () => {
    const g = fixture(); g.state.loop.currentRegionId = "village_bellhollow";
    g.state.flags.sema_commission_known = true;
    g.state.loop.resources.inkcap_sample = D(1); g.state.loop.resources.intact_boar_tusk_pair = D(1);
    g.state.loop.hydration = 0; g.state.loop.satiety = 0;
    g.state.loop.health = (16 * 600) / 3600;
    expect(g.performAction("act_deliver_sema_materials")).toBe(true); g.advanceLoop(600);
    expect(g.state.loop.ended?.cause).toBe("death"); expect(amount(g, "sema_archive_key")).toBe(0);
  });

  it("repairs missing old-save inventory to zero without inferring possession", () => {
    const g = fixture();
    for (const id of ["sema_archive_key", "boar_carcass", "inkcap_sample", "intact_boar_tusk_pair"]) delete g.state.loop.resources[id];
    expect(g.importSave(g.exportSave())).toBe(true);
    for (const id of ["sema_archive_key", "boar_carcass", "inkcap_sample", "intact_boar_tusk_pair"]) expect(amount(g, id)).toBe(0);
  });
});

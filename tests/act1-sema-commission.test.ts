import { describe, expect, it } from "vitest";
import { D } from "../src/engine/num";
import { setSkillCompetence } from "../src/engine/skills";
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
  it("makes unidentified tasting optional and grants no identification or materials", () => {
    const g = fixture();
    const before = { ...g.state.persistent.progress };
    expect(g.performAction("act_taste_unknown_fungus")).toBe(true);
    expect(g.state.persistent.journal.topics).toContain("topic_unknown_fungus_poison");
    g.cancelTask(); expect(g.state.loop.activeTask).not.toBeNull();
    g.advanceLoop(10);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.persistent.progress).toEqual(before);
    expect(g.state.flags.silver_gill_inkcap_identified).not.toBe(true);
    expect(amount(g, "inkcap_sample")).toBe(0);
  });
  it("requires the exact specimens together, not location or request Knowledge", () => {
    const g = fixture(); g.state.loop.currentRegionId = "village_bellhollow";
    finish(g, "act_ask_sema_about_archive");
    expect(g.state.flags.sema_commission_known).toBe(true);
    g.state.loop.resources.herbs = D(100);
    g.state.loop.resources.ruined_boar_tusks = D(1);
    expect(g.performAction("act_deliver_sema_materials")).toBe(false);
    expect(amount(g, "sema_archive_key")).toBe(0);
    g.state.loop.resources.inkcap_sample = D(1);
    expect(g.performAction("act_deliver_sema_materials")).toBe(false);
    expect(amount(g, "inkcap_sample")).toBe(1);
  });

  it("separates mushroom identification from a current specimen", () => {
    const g = fixture(); g.state.flags.sema_commission_known = true;
    finish(g, "act_identify_sema_inkcap");
    expect(g.state.flags.silver_gill_inkcap_identified).not.toBe(true);
    expect(amount(g, "inkcap_sample")).toBe(0);
    finish(g, "act_identify_sema_inkcap");
    expect(g.state.flags.silver_gill_inkcap_identified).toBe(true);
    expect(amount(g, "inkcap_sample")).toBe(0);
    finish(g, "act_gather_sema_inkcap");
    expect(amount(g, "inkcap_sample")).toBe(1);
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
    finish(g, "act_identify_sema_inkcap"); finish(g, "act_identify_sema_inkcap");
    finish(g, "act_gather_sema_inkcap"); finish(g, "act_hunt_boar", "m_hunt_boar_prepared");
    finish(g, "act_extract_boar_tusks", "m_extract_boar_tusks_carefully");
    expect(amount(g, "intact_boar_tusk_pair")).toBe(1);
    g.state.loop.currentRegionId = "village_bellhollow";
    const competence = g.state.persistent.progress["skill:hunting:competence"];
    finish(g, "act_deliver_sema_materials");
    expect(amount(g, "sema_archive_key")).toBe(1);
    expect(amount(g, "inkcap_sample")).toBe(0); expect(amount(g, "intact_boar_tusk_pair")).toBe(0);
    expect(g.state.persistent.progress["skill:hunting:competence"]).toBe(competence);
    expect(g.performAction("act_deliver_sema_materials")).toBe(false);
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    for (const id of ["sema_archive_key", "boar_carcass", "inkcap_sample", "intact_boar_tusk_pair"]) expect(amount(g, id)).toBe(0);
    expect(g.state.flags.field_dressing_known).toBe(true);
    expect(g.state.flags.silver_gill_inkcap_identified).toBe(true);
    expect(g.state.loop.worldState.sema_commission_delivered).not.toBe(true);
    finish(g, "act_gather_sema_inkcap"); expect(amount(g, "inkcap_sample")).toBe(1);
  });

  it("never grants a carcass for a fatal reckless hunt", () => {
    const g = fixture(); finish(g, "act_hunt_boar", "m_charge_boar");
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(amount(g, "boar_carcass")).toBe(0);
    expect(g.state.loop.inLoopClockSec).toBeCloseTo(2000);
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

import { describe, expect, it, vi } from "vitest";
import type { SchoolId } from "../src/model/types";
import { D } from "../src/engine/num";
import { effectiveActionTimeSec } from "../src/engine/modifiers";
import { journalQuestEntries } from "../src/ui/journalQuestView";
import { skipDialogue, veteranTestGame } from "./helpers";

const chamber = "wizard_tower_inner";
const compare = "act_compare_soulscape_returns";
const demonstrate = "m_demonstrate_soulscape";
const confront = "act_confront_wizard";
type Game = ReturnType<typeof veteranTestGame>;

function time(g: Game, seconds: number) {
  g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = seconds;
}

function enter(g: Game) {
  g.state.loop.currentRegionId = chamber;
  g.state.loop.worldState.path_open = true;
  g.state.loop.worldState.gate_open = true;
}

function master(g: Game, school: SchoolId, level: number) {
  g.state.flags["school_" + school + "_known"] = true;
  for (const form of g.content.schools[school].tiers) {
    if (form.tier <= level && form.knowledgeFlag) g.state.flags[form.knowledgeFlag] = true;
  }
  g.state.persistent.aptitude[school].level = level;
}

function fixture() {
  const g = veteranTestGame("girl");
  g.state.meta.pacingPreset = "shortClock";
  g.state.flags.bandit_wall_cleared = true;
  g.state.loop.doomClock.totalDurationSec = 12 * 3600;
  enter(g);
  g.state.persistent.journal.topics.push("topic_ritual_anchor");
  master(g, "glyphs", 2);
  for (const school of ["manaControl", "transmutation", "manaFusion"] as const)
    master(g, school, 1);
  return g;
}

function finish(g: Game, id: string, method?: string) {
  expect(g.performAction(id, method), id).toBe(true);
  for (let i = 0; g.state.loop.activeTask && !g.state.loop.ended && i < 5; i++) {
    g.advanceLoop(Math.max(0.001, g.state.loop.activeTask.remainingLoopSec));
    skipDialogue(g);
  }
  expect(g.state.loop.activeTask, id + " settled").toBeNull();
}

function next(g: Game) {
  g.voluntaryReset();
  g.beginNextLoop();
  skipDialogue(g);
  enter(g);
}

describe("Act I's Unified Mana Theory", () => {
  it("turns a wrong groove and a missed rescue into research, then saves with Tier I schools", () => {
    const g = fixture();
    const journal = () => journalQuestEntries(g).main;
    expect(g.performAction("act_shape_soulscape_slate")).toBe(false);
    finish(g, "act_study_ritual_rings");
    finish(g, "act_read_candidate_screening");
    g.state.persistent.aptitude.transmutation.level = 0;
    expect(journal()?.text).toContain("Master Transmutation I");
    expect(g.performAction("act_shape_soulscape_slate")).toBe(false);
    g.state.persistent.aptitude.transmutation.level = 1;
    finish(g, "act_shape_soulscape_slate");
    expect(g.performAction(compare, "m_compare_soulscape_returns")).toBe(false);
    finish(g, "act_fit_soulscape_witness", "m_witness_bright");
    expect(g.state.persistent.journal.topics).toContain("note_soulscape_inlet");
    expect(g.state.persistent.journal.topics).not.toContain("evidence_living_anchor");
    expect(journal()?.status).toBe("nextLoop");
    expect(g.performAction("act_fit_soulscape_witness", "m_witness_return")).toBe(false);

    next(g);
    expect(g.state.loop.worldState.soulscape_slate_cut).not.toBe(true);
    expect(g.state.persistent.journal.topics).toContain("note_soulscape_inlet");
    g.state.loop.worldState.terminal_coupling = "coupled";
    g.state.loop.worldState.terminal_coupling_observed = true;
    g.state.flags.terminal_lock_observed_once = true;
    time(g, 5 * 3600 + 1);
    expect(journal()?.actionId).toBe("act_shape_soulscape_slate");
    finish(g, "act_shape_soulscape_slate");
    finish(g, "act_fit_soulscape_witness", "m_witness_return");
    expect(journal()?.actionId).toBe(compare);
    g.state.loop.resources.mana = D(8);
    finish(g, compare, "m_compare_soulscape_returns");
    expect(g.state.persistent.aptitude.life.level).toBe(0);
    expect(g.state.persistent.journal.topics).not.toContain("evidence_living_anchor");
    expect(g.performAction("act_read_vane_authorization")).toBe(false);
    finish(g, "act_read_soulscape_authorization");
    g.state.persistent.aptitude.manaFusion.level = 0;
    expect(journal()?.text).toContain("Master Mana Fusion I");
    expect(g.performAction("act_braid_soulscape_theory")).toBe(false);
    g.state.persistent.aptitude.manaFusion.level = 1;
    finish(g, "act_braid_soulscape_theory");
    expect(journal()?.actionId).toBe("act_calibrate_soulscape_terminal");
    finish(g, "act_calibrate_soulscape_terminal");
    expect(g.state.persistent.journal.topics).toContain("knowledge_terminal_coupling_exact");
    expect(journal()?.status).toBe("nextLoop");
    expect(g.performAction("act_rebuild_soulscape")).toBe(false);

    next(g);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.persistent.journal.topics).toContain("evidence_unified_proof");
    expect(journal()?.actionId).toBe("act_rebuild_soulscape");
    expect(g.performAction(confront, "m_present_proof")).toBe(false);
    expect(g.performAction(confront, demonstrate)).toBe(false);
    g.state.loop.resources.mana = D(8);
    finish(g, "act_rebuild_soulscape");
    expect(journal()?.methods.map(x => x.id)).toEqual([demonstrate]);
    finish(g, confront, "m_plead");
    expect(g.state.loop.worldState.terminal_coupling).not.toBe("prevented");
    finish(g, confront, demonstrate);
    expect(g.state.loop.worldState.terminal_coupling).toBe("prevented");
    expect(journal()?.status).toBe("done");

    next(g);
    expect(g.state.loop.worldState.soulscape_construct_ready).not.toBe(true);
    expect(g.performAction(confront, demonstrate)).toBe(false);
    g.state.loop.resources.mana = D(8);
    finish(g, "act_rebuild_soulscape");
    finish(g, confront, demonstrate);
    expect(g.state.loop.worldState.terminal_coupling).toBe("prevented");
  });

  it("lets a recorded Life II reading replace the slate trial, not the theory", () => {
    const g = fixture();
    g.state.flags.trail_dressing_recipe_known = true;
    master(g, "life", 2);
    finish(g, "act_study_ritual_rings");
    finish(g, "act_read_anchor_bindings");
    g.state.loop.resources.mana = D(8);
    expect(g.performAction(compare, "m_compare_soulscape_returns")).toBe(false);
    finish(g, compare, "m_compare_soulscape_with_life");
    expect(g.state.flags.soulscape_readings_known).toBe(true);
    expect(g.state.flags.soulscape_experiment_known).not.toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain("evidence_unified_proof");
  });

  it("cannot demonstrate after the lock", () => {
    const g = fixture();
    g.state.flags.soulscape_experiment_known = true;
    g.state.persistent.journal.topics.push(
      "evidence_unified_proof", "evidence_candidate_screening", "evidence_vane_authorization",
    );
    g.state.loop.worldState.soulscape_construct_ready = true;
    const method = g.content.actions[confront].methods.find(method => method.id === demonstrate)!;
    expect(g.methodAvailable(method)).toBe(true);
    g.state.loop.worldState.terminal_coupling = "coupled";
    expect(g.methodAvailable(method)).toBe(false);
    expect(g.performAction(confront, demonstrate)).toBe(false);
  });

  it("does not rescue if the witness demonstration reaches the exact lock", () => {
    const g = fixture();
    g.state.flags.soulscape_experiment_known = true;
    g.state.persistent.journal.topics.push(
      "evidence_unified_proof", "evidence_candidate_screening", "evidence_vane_authorization",
    );
    g.state.loop.worldState.soulscape_construct_ready = true;
    const action = g.content.actions[confront];
    const method = action.methods.find(method => method.id === demonstrate)!;
    const duration = effectiveActionTimeSec(g.state, g.content, action, method);
    time(g, 5 * 3600 - duration);
    expect(g.performAction(confront, demonstrate)).toBe(true);
    g.advanceLoop(duration);
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(g.activeDialogue?.def.id).toBe("dlg_terminal_coupling_failed");
  });

  it("trickles only in lived time after mastering Breath, and does not cap other mana", () => {
    const g = fixture();
    g.state.persistent.aptitude.manaControl.level = 0;
    g.state.flags.magic_manaControl_foundation_known = true;
    g.advanceLoop(1200);
    expect(g.state.loop.resources.mana.toNumber()).toBe(0);
    g.state.persistent.aptitude.manaControl.level = 1;
    vi.useFakeTimers();
    try {
      g.start();
      vi.advanceTimersByTime(3000);
    } finally {
      g.stop();
      vi.useRealTimers();
    }
    expect(g.state.loop.resources.mana.toNumber()).toBe(0);
    expect(g.performAction("act_shape_soulscape_slate")).toBe(false);
    g.state.loop.currentRegionId = "village_bellhollow";
    finish(g, "act_listen_gossip");
    expect(g.state.loop.resources.mana.toNumber()).toBeCloseTo(g.state.loop.inLoopClockSec * 0.15 / 60);
    finish(g, "act_explore_village_bellhollow");
    finish(g, "act_explore_village_bellhollow");
    expect(g.state.loop.resources.mana.toNumber()).toBeCloseTo(12);
    g.state.loop.resources.mana = D(40);
    finish(g, "act_explore_village_bellhollow");
    expect(g.state.loop.resources.mana.toNumber()).toBe(40);
    next(g);
    expect(g.state.loop.resources.mana.toNumber()).toBe(0);
    expect(g.state.persistent.aptitude.manaControl.level).toBe(1);
  });
});

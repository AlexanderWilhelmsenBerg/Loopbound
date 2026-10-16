import { describe, expect, it } from "vitest";
import { skipDialogue, veteranTestGame } from "./helpers";

function fixture(region = "wizard_tower_inner") {
  const g = veteranTestGame(); g.state.loop.currentRegionId = region;
  return g;
}
function finish(g: ReturnType<typeof fixture>, action: string, method?: string) {
  expect(g.performAction(action, method)).toBe(true); skipDialogue(g);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec); skipDialogue(g);
}
function informed() {
  const g = fixture(); g.state.flags.vane_ward_release_known = true;
  reader(g);
  return g;
}
function reader(g: ReturnType<typeof fixture>) {
  g.state.flags.school_glyphs_known = true;
  g.state.flags.magic_glyphs_tier_2_known = true;
  g.state.persistent.aptitude.glyphs.level = 2;
}
function setClock(g: ReturnType<typeof fixture>, sec: number) {
  g.state.loop.inLoopClockSec = sec; g.state.loop.doomClock.elapsedSec = sec;
}

describe("Vane's defensive ward", () => {
  it("teaches only observed response from a fatal unprepared assault", () => {
    const g = fixture(); const progress = { ...g.state.persistent.progress };
    const attack = g.content.actions.act_attack_vane.methods[0];
    expect(g.methodKnownDangerWarning(attack)).toBeNull();
    expect(g.performAction("act_attack_vane", "m_attack_vane")).toBe(true); skipDialogue(g);
    g.cancelTask(); expect(g.state.loop.activeTask).not.toBeNull();
    expect(g.travelTo("wizard_tower_outer")).toBe(false);
    g.advanceLoop(10);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.persistent.progress).toEqual(progress);
    expect(g.state.persistent.journal.topics).toContain("topic_vane_ward_response");
    expect(g.state.flags.vane_ward_release_known).not.toBe(true);
    expect(g.state.loop.worldState.ward_released).not.toBe(true);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(48 * 3600);
    expect(g.state.loop.repsThisLoop).toEqual({});
  });

  it("allows safe observation without Aptitude, death or a release solution", () => {
    const g = fixture(); finish(g, "act_observe_vane_ward");
    expect(g.state.flags.vane_ward_response_known).toBe(true);
    expect(g.state.flags.vane_ward_release_known).not.toBe(true);
    expect(g.state.loop.health).toBe(100);
    expect(g.methodKnownDangerWarning(g.content.actions.act_attack_vane.methods[0])).toMatch(/striking Vane/);
  });

  it("independently researches the release outside the ward without any assault", () => {
    const g = fixture("wizard_tower_outer");
    expect(g.performAction("act_study_vane_ward")).toBe(false);
    reader(g);
    for (let i = 0; i < 4; i++) finish(g, "act_study_vane_ward");
    expect(g.state.flags.vane_ward_release_known).toBe(true);
    expect(g.state.persistent.journal.topics).toContain("topic_vane_ward_response");
    expect(g.state.persistent.journal.topics).toContain("topic_vane_ward_release");
    expect(g.state.loop.worldState.ward_released).not.toBe(true);
    expect(g.state.loop.health).toBe(100);
    expect(g.state.persistent.aptitude.glyphs.xp.eq(0)).toBe(true);
  });

  it("retains partial research through cancellation and reset without physical release", () => {
    const g = fixture("wizard_tower_outer"); reader(g);
    expect(g.performAction("act_study_vane_ward")).toBe(true); g.advanceLoop(600); g.cancelTask();
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.persistent.progress.work_vane_ward_release).toBeCloseTo(12.5);
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    expect(g.state.persistent.progress.work_vane_ward_release).toBeCloseTo(12.5);
    expect(g.state.loop.worldState.ward_released).not.toBe(true);
  });

  it("releases only the current defense and leaves the separate confrontation usable", () => {
    const g = informed(); finish(g, "act_release_vane_ward");
    expect(g.state.loop.worldState.ward_released).toBe(true);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(48 * 3600);
    expect(g.actionDoneThisLoop("act_confront_wizard")).toBe(false);
    expect(g.performAction("act_attack_vane")).toBe(false);
    expect(g.performAction("act_confront_wizard", "m_plead")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec); skipDialogue(g);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(48 * 3600);
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    expect(g.state.flags.vane_ward_release_known).toBe(true);
    expect(g.state.loop.worldState.ward_released).not.toBe(true);
  });

  it.each([-0.001, 0, 0.001])("settles release at the strict coupling boundary with %ss offset", (offset) => {
    const g = informed(); setClock(g, 36 * 3600 - 900 + offset);
    finish(g, "act_release_vane_ward");
    expect(g.state.loop.worldState.ward_released === true).toBe(offset < 0);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(48 * 3600);
    expect(g.state.flags.vane_ward_release_known).toBe(true);
  });

  it("preserves legitimate old proof rescue without manufacturing new ward access", () => {
    const g = fixture();
    g.state.persistent.journal.topics.push("evidence_unified_proof", "evidence_candidate_screening", "evidence_vane_authorization");
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.flags.vane_ward_release_known).not.toBe(true);
    finish(g, "act_confront_wizard", "m_present_proof");
    expect(g.state.loop.doomClock.totalDurationSec).toBe(120 * 3600);
    expect(g.state.loop.worldState.ward_released).not.toBe(true);
  });
});

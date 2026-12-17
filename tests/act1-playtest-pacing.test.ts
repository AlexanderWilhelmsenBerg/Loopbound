import { describe, expect, it } from "vitest";
import { resolveDeadlineProjection, safeDeadlineTimestampText } from "../src/engine/deadlines";
import { effectiveActionTimeSec } from "../src/engine/modifiers";
import { D } from "../src/engine/num";
import type { PacingPreset } from "../src/model/types";
import type { SaveAdapter } from "../src/platform/saveAdapter";
import { newTestGame, skipDialogue } from "./helpers";

const shortLock = 5 * 3600;
const shortEnd = 12 * 3600;
const corrected = 120 * 3600;
const standardEnd = 48 * 3600;
const ritualTopics = [
  "topic_ritual_anchor", "evidence_glyph_grammar", "evidence_living_anchor",
  "evidence_flow_imbalance", "evidence_scale_error", "evidence_unified_proof",
  "evidence_candidate_screening", "evidence_vane_authorization",
];

function start(pacing?: PacingPreset) {
  const g = newTestGame();
  g.selectGender("boy", pacing);
  skipDialogue(g);
  return g;
}

function fixture(pacing: PacingPreset) {
  const g = start(pacing);
  g.state.flags.wore_amulet_once = true;
  g.state.loop.loopNumber = 2;
  g.state.loop.currentRegionId = "wizard_tower_inner";
  g.state.persistent.journal.topics.push(...ritualTopics);
  return g;
}

function setTime(g: ReturnType<typeof start>, sec: number) {
  g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = sec;
}

function memoryAdapter(): SaveAdapter {
  let stored: string | null = null;
  return {
    name: "in-memory",
    load: () => Promise.resolve(stored),
    save: (_key, data) => { stored = data; return Promise.resolve(); },
    clear: () => { stored = null; return Promise.resolve(); },
  };
}

describe("fresh-save loop pacing presets", () => {
  it.each([false, true])("starts the first timed loop with stale opening deadlines: %s", (staleOpening) => {
    const g = start("shortClock");
    setTime(g, shortLock + 60);
    g.state.loop.currentRegionId = "amulet_hollow";
    g.state.loop.worldState.left_orchard = true;
    g.state.loop.resolvedBoundaries.push("evt_orchard_raid");
    if (staleOpening) {
      const stale = ["evt_terminal_coupling_deadline", "evt_orm_takes_load"];
      g.state.loop.firedEvents.push(...stale);
      g.state.loop.resolvedBoundaries.push(...stale);
      g.state.loop.worldState.terminal_coupling = "coupled";
      g.state.loop.worldState.orm_shelf_closed_this_loop = true;
    }
    g.state.loop.unlockedActions.push("act_wear_amulet");
    expect(g.performAction("act_wear_amulet", "m_wear")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.activeDialogue?.def.id).toBe("dlg_amulet_bound");
    expect(g.state.loop.inLoopClockSec).toBe(0);
    expect(g.state.loop.doomClock).toMatchObject({ elapsedSec: 0, totalDurationSec: shortEnd });
    expect(g.state.loop.worldState["engine:scheduledBoundary:hollow_sentry_first_search"]).toBe(1500);
    expect(g.state.loop.ended).toBeNull();
    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.state.loop.worldState.orm_shelf_closed_this_loop).not.toBe(true);
    expect(g.state.loop.resolvedBoundaries).not.toContain("evt_terminal_coupling_deadline");
    skipDialogue(g);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.doomClock.elapsedSec).toBe(0);
    expect(g.performAction("act_hide_in_hollow", "m_hide")).toBe(true);
    g.advanceLoop(60);
    expect(g.state.loop.inLoopClockSec).toBe(60);
    expect(g.state.loop.doomClock.elapsedSec).toBe(60);
  });

  it.each([
    ["standard", standardEnd, 36 * 3600],
    ["shortClock", shortEnd, shortLock],
  ] as const)("chooses %s before the first playable loop and preserves it through reset", (pacing, end, lock) => {
    const g = start(pacing);
    expect(g.state.loop.loopNumber).toBe(1);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(end);
    g.advanceLoop(end);
    expect(g.state.loop.inLoopClockSec).toBe(0); // no selected task
    g.selectGender("girl", pacing === "standard" ? "shortClock" : "standard");
    expect(g.state.meta.pacingPreset).toBe(pacing);
    g.state.flags.wore_amulet_once = true;
    setTime(g, end);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    g.beginNextLoop();
    expect(g.state.loop.loopNumber).toBe(2);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(end);
    expect(g.content.storyEvents.find(e => e.id === "evt_terminal_coupling_deadline")?.trigger)
      .toEqual({ type: "inLoopBoundary", sec: 36 * 3600 });
    g.state.flags.deadline_terminal_exact_known = true;
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_terminal_coupling").targetSec).toBe(lock);
  });

  it("survives storage reload and export/import; a full wipe returns to Standard", async () => {
    const adapter = memoryAdapter();
    const original = newTestGame();
    await original.init(adapter);
    original.selectGender("girl", "shortClock");
    skipDialogue(original);
    await original.save();
    const restored = newTestGame();
    await restored.init(adapter);
    expect(restored.state.meta.pacingPreset).toBe("shortClock");
    expect(restored.state.meta.protagonistGender).toBe("girl");
    expect(restored.state.loop.doomClock.totalDurationSec).toBe(shortEnd);
    const fromExport = start();
    expect(fromExport.importSave(restored.exportSave())).toBe(true);
    expect(fromExport.state.meta.pacingPreset).toBe("shortClock");
    expect(fromExport.state.loop.doomClock.totalDurationSec).toBe(shortEnd);
    await restored.wipeSave();
    expect(restored.state.meta.protagonistGender).toBeNull();
    expect(restored.state.meta.pacingPreset).toBe("standard");
    expect(restored.state.loop.doomClock.totalDurationSec).toBe(standardEnd);
  });

  it.each([undefined, "invented"])("repairs prior or invalid preset %s to Standard", (preset) => {
    const legacy = JSON.parse(Buffer.from(start().exportSave(), "base64").toString("utf8"));
    legacy.meta.pacingPreset = preset;
    const short = start("shortClock");
    expect(short.importSave(Buffer.from(JSON.stringify(legacy)).toString("base64"))).toBe(true);
    expect(short.state.meta.pacingPreset).toBe("standard");
    expect(short.state.loop.doomClock.totalDurationSec).toBe(standardEnd);
  });

  it("uses the calibrated short targets but keeps unknown precise timestamps masked", () => {
    const g = fixture("shortClock");
    expect(safeDeadlineTimestampText(g.state, g.content, shortLock, String))
      .toBe("time known only approximately");
    expect(safeDeadlineTimestampText(g.state, g.content, shortEnd, String))
      .toBe("time known only approximately");
    g.state.flags.ritual_layout_memorized = true;
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_terminal_coupling"))
      .toMatchObject({ stage: "approximate", targetSec: null, text: "The terminal lock comes late in the afternoon." });
    g.state.flags.deadline_terminal_exact_known = true;
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_terminal_coupling"))
      .toMatchObject({ stage: "exact", targetSec: shortLock, text: "complete before Day 1 · 17:00" });
    g.state.flags.deadline_uncorrected_exact_known = true;
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_catastrophe_uncorrected").targetSec)
      .toBe(shortEnd);
  });

  it.each([0.5, 0, -0.5])("rescue succeeds only strictly before the short lock (%d s margin)", (margin) => {
    const g = fixture("shortClock");
    const action = g.content.actions.act_confront_wizard;
    const method = action.methods.find(m => m.id === "m_present_proof")!;
    const duration = effectiveActionTimeSec(g.state, g.content, action, method);
    setTime(g, shortLock - duration - margin);
    expect(g.performAction(action.id, method.id)).toBe(true);
    g.advanceLoop(duration);
    expect(g.state.loop.worldState.terminal_coupling).toBe(margin > 0 ? "prevented" : "coupled");
    expect(g.state.loop.doomClock.totalDurationSec).toBe(margin > 0 ? corrected : shortEnd);
  });

  it("explains the proof and missing records in the chamber", () => {
    const g = fixture("shortClock");
    const confrontation = g.content.actions.act_confront_wizard;
    const proof = confrontation.methods.find(method => method.id === "m_present_proof")!;
    g.state.persistent.journal.topics = ritualTopics.filter(id =>
      !["evidence_unified_proof", "evidence_candidate_screening", "evidence_vane_authorization"].includes(id)
    );
    expect(g.shownLockedMethods(confrontation)).toContain(proof);
    expect(g.methodBlockedReason(proof)).toContain("Fuse proof");
    g.state.persistent.journal.topics.push("evidence_unified_proof");
    expect(g.shownLockedMethods(confrontation)).toContain(proof);
    expect(g.methodBlockedReason(proof)).toContain("Read the candidate screening record");
    for (const id of ["act_read_candidate_screening", "act_read_vane_authorization"]) {
      expect(g.performAction(id)).toBe(true);
      g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec); skipDialogue(g);
    }
    expect(g.methodAvailable(proof)).toBe(true);
  });

  it.each([false, true])("can present proof in the same loop after a plea, including legacy saves (%s)", legacy => {
    const g = fixture("shortClock");
    setTime(g, 2700);
    expect(g.performAction("act_confront_wizard", "m_plead")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    expect(g.state.loop.worldState.terminal_coupling ?? "unresolved").toBe("unresolved");
    if (legacy) {
      g.state.loop.worldState.done_act_confront_wizard = true;
      delete g.state.loop.worldState.vane_pleaded;
      expect(g.importSave(g.exportSave())).toBe(true);
    }
    expect(g.actionDoneThisLoop("act_confront_wizard")).toBe(false);
    expect(g.performAction("act_confront_wizard", "m_plead")).toBe(false);
    expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.state.loop.worldState.terminal_coupling).toBe("prevented");
    expect(g.actionDoneThisLoop("act_confront_wizard")).toBe(true);
  });

  it("lets missed-loop investigations finish, carries the proof, and rescues on a new attempt", () => {
    const g = fixture("shortClock");
    g.state.persistent.journal.topics = ritualTopics.filter(id => id !== "evidence_unified_proof");
    g.state.persistent.aptitude.manaFusion.level = 2;
    g.state.loop.resources.mana = D(30);
    setTime(g, shortLock - 10);
    expect(g.performAction("act_fuse_the_proof")).toBe(true);
    g.advanceLoop(10);
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(g.state.loop.activeTask?.id).toBe("act_fuse_the_proof");
    expect(g.state.persistent.journal.topics).toContain("knowledge_terminal_coupling_observed");
    expect(g.activeDialogue?.def.id).toBe("dlg_terminal_coupling_failed");
    skipDialogue(g);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    expect(g.state.persistent.journal.topics).toContain("evidence_unified_proof");
    expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(false);
    expect(g.performAction("act_confront_wizard", "m_plead")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.dialogueLineText()).toContain("which mark closed");
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
    skipDialogue(g);
    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    expect(g.state.persistent.journal.topics).toContain("knowledge_terminal_coupling_observed");
    expect(g.state.loop.worldState.terminal_coupling_observed).not.toBe(true);
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_terminal_coupling"))
      .toMatchObject({ stage: "approximate", targetSec: null, text: expect.stringContaining("between 4 and 6 hours") });
    expect(safeDeadlineTimestampText(g.state, g.content, shortLock, String))
      .toBe("time known only approximately");
    g.state.loop.currentRegionId = "wizard_tower_inner";
    expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.state.loop.worldState.terminal_coupling).toBe("prevented");
  });

  it("does not disclose events outside the tower; records short expiry and crosses old forecast after rescue", () => {
    const g = fixture("shortClock");
    g.state.loop.currentRegionId = "village_bellhollow";
    g.state.flags.ritual_layout_memorized = true;
    setTime(g, shortLock - 1);
    const projection = () => resolveDeadlineProjection(g.state, g.content, "deadline_terminal_coupling");
    const outsideCue = projection();
    expect(outsideCue).toMatchObject({ stage: "approximate", targetSec: null });
    expect(g.performAction("act_listen_gossip")).toBe(true);
    g.advanceLoop(1);
    expect(g.state.loop.inLoopClockSec).toBe(shortLock);
    expect(projection()).toEqual(outsideCue);
    expect(g.state.loop.log.some(entry => JSON.stringify(entry).match(/terminal coupling|anchor locked/i))).toBe(false);
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(g.activeDialogue).toBeNull();
    expect(g.state.persistent.journal.topics).not.toContain("knowledge_terminal_coupling_observed");
    setTime(g, shortEnd);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.state.persistent.journal.topics).toContain("knowledge_catastrophe_uncorrected_observed");
    g.beginNextLoop();
    skipDialogue(g);
    g.state.loop.currentRegionId = "wizard_tower_inner";
    expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    setTime(g, shortEnd);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.ended).toBeNull();
    expect(g.state.loop.doomClock.totalDurationSec).toBe(corrected);
    expect(g.state.persistent.journal.topics).toContain("knowledge_old_forecast_invalidated");
  });
});

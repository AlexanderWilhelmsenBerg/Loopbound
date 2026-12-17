import { describe, expect, it } from "vitest";
import { Game } from "../src/engine/Game";
import { LoopboundGame } from "../src/engine/LoopboundGame";
import { evaluateEvents } from "../src/engine/EventEngine";
import {
  activeCatastropheDeadlineProjection,
  resolveCompletionDeadlineFeasibility,
  resolveDeadlineProjection,
  safeDeadlineTimestampText,
  transitionLoopState,
} from "../src/engine/deadlines";
import {
  effectiveActionTimeSec,
  masterySpeedFromReps,
  resolveTravelEdgeTime,
} from "../src/engine/modifiers";
import { needLossForSeconds } from "../src/engine/survival";
import { serializeGameState } from "../src/engine/serialize";
import { D } from "../src/engine/num";
import { loadContent } from "../src/content";
import { applyFrameworkMetadata } from "../src/content/editableContent";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";

const TERMINAL = 129600;
const UNCORRECTED = 172800;
const CORRECTED = 432000;

function baseGame(): Game {
  const g = new Game(applyFrameworkMetadata(loadContent()));
  g.state = g.freshState();
  g.state.meta.protagonistGender = "boy";
  g.state.flags.wore_amulet_once = true;
  return g;
}

function towerGame(): Game {
  const g = baseGame();
  g.state.loop.currentRegionId = "wizard_tower_inner";
  return g;
}

function addTopics(g: Game, ...ids: string[]): void {
  for (const id of ids) {
    if (!g.state.persistent.journal.topics.includes(id)) {
      g.state.persistent.journal.topics.push(id);
    }
  }
}

function proofReady(g: Game): void {
  addTopics(
    g,
    "evidence_glyph_grammar",
    "evidence_living_anchor",
    "evidence_flow_imbalance",
    "evidence_scale_error",
    "evidence_unified_proof",
    "evidence_candidate_screening",
    "evidence_vane_authorization",
  );
}

function forceReady(g: Game): void {
  addTopics(g, "evidence_glyph_grammar", "evidence_living_anchor");
  g.state.persistent.aptitude.evocation.level = 3;
  g.state.persistent.aptitude.manaFusion.level = 2;
  g.state.loop.resources.mana = D(100);
}

function setClock(g: Game, sec: number): void {
  g.state.loop.inLoopClockSec = sec;
  g.state.loop.doomClock.elapsedSec = sec;
}

function actionDuration(g: Game, actionId: string, methodId: string): number {
  const action = g.content.actions[actionId];
  const method = action.methods.find((candidate) => candidate.id === methodId)!;
  return effectiveActionTimeSec(g.state, g.content, action, method);
}

function performAndFinish(g: Game, actionId: string, methodId: string): void {
  const duration = actionDuration(g, actionId, methodId);
  expect(g.performAction(actionId, methodId)).toBe(true);
  g.advanceLoop(duration);
}

function encodedState(g: Game): string {
  return Buffer.from(serializeGameState(g.state), "utf8").toString("base64");
}

function addProbeAction(g: Game, id: string, durationSec: number, danger = false): void {
  g.content.actions[id] = {
    id,
    displayName: "Slice 11 probe",
    regionId: "amulet_hollow",
    repeatable: false,
    category: "Utility",
    exertion: "None",
    persistence: [],
    methods: [{
      id: "m_probe",
      label: "Probe",
      primaryStat: "muscleMemory:investigation",
      animationCategory: "idle",
      baseTimeCostSec: durationSec,
      grants: [{ type: "setFlag", flag: "slice11_probe_completed", value: true }],
      ...(danger
        ? { danger: { healthDamagePerHour: 3600, disclosure: "known" as const, deathHeadline: "Probe death." } }
        : {}),
    }],
  };
}

describe("Slice 11 deterministic acceptance proofs 1-79", () => {
  it("1. prevention completion at 129599.x succeeds", () => {
    const g = towerGame();
    proofReady(g);
    const duration = actionDuration(g, "act_confront_wizard", "m_present_proof");
    setClock(g, 129599.5 - duration);
    performAndFinish(g, "act_confront_wizard", "m_present_proof");
    expect(g.state.loop.worldState.terminal_coupling).toBe("prevented");
    expect(g.state.loop.doomClock.totalDurationSec).toBe(CORRECTED);
  });

  it("2. completion at exactly 129600 loses", () => {
    const g = towerGame();
    proofReady(g);
    const duration = actionDuration(g, "act_confront_wizard", "m_present_proof");
    setClock(g, TERMINAL - duration);
    performAndFinish(g, "act_confront_wizard", "m_present_proof");
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(g.state.loop.doomClock.totalDurationSec).toBe(UNCORRECTED);
  });

  it("3. completion after 129600 loses", () => {
    const g = towerGame();
    proofReady(g);
    g.advanceLoop(TERMINAL);
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(false);
  });

  it("4. start-before and finish-after loses", () => {
    const g = towerGame();
    proofReady(g);
    const duration = actionDuration(g, "act_confront_wizard", "m_present_proof");
    setClock(g, TERMINAL - duration / 2);
    expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(true);
    g.advanceLoop(duration);
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(g.state.loop.activeTask).toBeNull();
  });

  it("5. partial work changes no deadline", () => {
    const g = towerGame();
    proofReady(g);
    expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(true);
    g.advanceLoop(300);
    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.state.loop.doomClock.totalDurationSec).toBe(UNCORRECTED);
  });

  it("6. unresolved becomes coupled at 129600", () => {
    const g = baseGame();
    g.advanceLoop(TERMINAL);
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
  });

  it("7. coupled is irreversible until reset", () => {
    const g = baseGame();
    expect(transitionLoopState(g.state, g.content, "terminal_coupling", "coupled")).toBe(true);
    expect(transitionLoopState(g.state, g.content, "terminal_coupling", "prevented")).toBe(false);
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
  });

  it("8. coupling does not end the loop", () => {
    const g = baseGame();
    g.advanceLoop(TERMINAL);
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(g.state.loop.ended).toBeNull();
  });

  it("9. proof and force routes both reach prevented plus corrected", () => {
    const proof = towerGame();
    proofReady(proof);
    performAndFinish(proof, "act_confront_wizard", "m_present_proof");
    expect([proof.state.loop.worldState.terminal_coupling, proof.state.loop.doomClock.totalDurationSec])
      .toEqual(["prevented", CORRECTED]);

    const force = towerGame();
    forceReady(force);
    performAndFinish(force, "act_confront_wizard", "m_disrupt_by_force");
    expect([force.state.loop.worldState.terminal_coupling, force.state.loop.doomClock.totalDurationSec])
      .toEqual(["prevented", CORRECTED]);
  });

  it("10. pleading changes neither state nor deadline", () => {
    const g = towerGame();
    performAndFinish(g, "act_confront_wizard", "m_plead");
    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.state.loop.doomClock.totalDurationSec).toBe(UNCORRECTED);
    expect(g.state.loop.ended).toBeNull();
  });

  it("11. duplicate prevention is idempotent and non-stacking", () => {
    const g = baseGame();
    expect(transitionLoopState(g.state, g.content, "terminal_coupling", "prevented")).toBe(true);
    setClock(g, 1000);
    expect(transitionLoopState(g.state, g.content, "terminal_coupling", "prevented")).toBe(true);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(CORRECTED);
    expect(g.state.loop.doomClock.elapsedSec).toBe(1000);
  });

  it("12. coupled to prevented is rejected", () => {
    const g = baseGame();
    transitionLoopState(g.state, g.content, "terminal_coupling", "coupled");
    expect(transitionLoopState(g.state, g.content, "terminal_coupling", "prevented")).toBe(false);
    expect(g.state.loop.doomClock.profileId).toBe("catastrophe_uncorrected");
  });

  it("13. opening loop starts at absolute 172800", () => {
    const g = baseGame();
    expect(g.state.loop.doomClock).toMatchObject({
      profileId: "catastrophe_uncorrected",
      totalDurationSec: UNCORRECTED,
      elapsedSec: 0,
    });
  });

  it("14. timely prevention assigns exactly absolute 432000", () => {
    const g = baseGame();
    setClock(g, 100000);
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    expect(g.state.loop.doomClock.totalDurationSec).toBe(CORRECTED);
  });

  it("15. prevention is replacement, not additive extension", () => {
    const g = baseGame();
    setClock(g, 120000);
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    expect(g.state.loop.doomClock.totalDurationSec).toBe(CORRECTED);
    expect(g.state.loop.doomClock.totalDurationSec).not.toBe(UNCORRECTED + CORRECTED);
    expect(g.state.loop.doomClock.totalDurationSec).not.toBe(120000 + CORRECTED);
  });

  it("16. uncorrected catastrophe ends at 172800", () => {
    const g = baseGame();
    g.advanceLoop(UNCORRECTED);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.state.loop.doomClock.elapsedSec).toBe(UNCORRECTED);
  });

  it("17. prevented loop survives 172800", () => {
    const g = baseGame();
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    g.advanceLoop(UNCORRECTED);
    expect(g.state.loop.ended).toBeNull();
    expect(g.state.loop.doomClock.totalDurationSec).toBe(CORRECTED);
  });

  it("18. corrected catastrophe ends at 432000", () => {
    const g = baseGame();
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    g.advanceLoop(CORRECTED);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.state.loop.doomClock.elapsedSec).toBe(CORRECTED);
  });

  it("19. one large step crossing 36h equals equivalent partitions", () => {
    const large = baseGame();
    const split = baseGame();
    large.advanceLoop(130000);
    split.advanceLoop(120000);
    split.advanceLoop(9600);
    split.advanceLoop(400);
    expect({
      state: large.state.loop.worldState.terminal_coupling,
      clock: large.state.loop.inLoopClockSec,
      doom: large.state.loop.doomClock,
      boundaries: large.state.loop.resolvedBoundaries,
    }).toEqual({
      state: split.state.loop.worldState.terminal_coupling,
      clock: split.state.loop.inLoopClockSec,
      doom: split.state.loop.doomClock,
      boundaries: split.state.loop.resolvedBoundaries,
    });
  });

  it("20. internal step divisibility does not affect physical result", () => {
    const a = baseGame();
    const b = baseGame();
    a.advanceLoop(130321);
    for (const step of [17, 113, 997, 8000, 12000, 50000, 59200 - 6]) b.advanceLoop(step);
    const remaining = 130321 - b.state.loop.inLoopClockSec;
    if (remaining > 0) b.advanceLoop(remaining);
    expect(b.state.loop.inLoopClockSec).toBeCloseTo(a.state.loop.inLoopClockSec, 6);
    expect(b.state.loop.worldState.terminal_coupling).toBe(a.state.loop.worldState.terminal_coupling);
    expect(b.state.loop.doomClock.profileId).toBe(a.state.loop.doomClock.profileId);
  });

  it("21. Health death exact tie still beats completion", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    g.state.flags.wore_amulet_once = true;
    g.state.loop.currentRegionId = "amulet_hollow";
    addProbeAction(g, "__slice11_health_tie", 100, true);
    g.state.loop.health = 100;
    expect(g.performAction("__slice11_health_tie", "m_probe")).toBe(true);
    g.advanceLoop(100);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.flags.slice11_probe_completed).not.toBe(true);
  });

  it("22. catastrophe expiry exact tie still beats completion", () => {
    const g = baseGame();
    g.state.loop.currentRegionId = "amulet_hollow";
    addProbeAction(g, "__slice11_catastrophe_tie", 100);
    transitionLoopState(g.state, g.content, "terminal_coupling", "coupled");
    setClock(g, UNCORRECTED - 100);
    expect(g.performAction("__slice11_catastrophe_tie", "m_probe")).toBe(true);
    g.advanceLoop(100);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.state.flags.slice11_probe_completed).not.toBe(true);
  });

  it("23. strict 36h boundary tie beats rescue completion", () => {
    const g = towerGame();
    proofReady(g);
    const duration = actionDuration(g, "act_confront_wizard", "m_present_proof");
    setClock(g, TERMINAL - duration);
    expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(true);
    g.advanceLoop(duration);
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(g.state.loop.worldState.confront_mode).toBeUndefined();
  });

  it("24. same-time strict events use priority then stable event id", () => {
    const g = baseGame();
    g.content.storyEvents.push(
      { id: "zz_low", trigger: { type: "inLoopBoundary", sec: 42 }, priority: 1, effects: [{ type: "log", text: "low" }] },
      { id: "bb_same", trigger: { type: "inLoopBoundary", sec: 42 }, priority: 5, effects: [{ type: "log", text: "b" }] },
      { id: "aa_same", trigger: { type: "inLoopBoundary", sec: 42 }, priority: 5, effects: [{ type: "log", text: "a" }] },
    );
    const fired = evaluateEvents({
      state: g.state,
      content: g.content,
      showDialogue: () => undefined,
      endLoop: () => undefined,
      grantAptitudeXp: () => undefined,
      grantResource: () => undefined,
      toast: () => undefined,
      playMusicCue: () => undefined,
    }, { kind: "inLoopBoundary", sec: 42 });
    expect(fired).toEqual(["aa_same", "bb_same", "zz_low"]);
  });

  it("25. restored save at a due 36h boundary settles before new action", () => {
    const source = towerGame();
    proofReady(source);
    setClock(source, TERMINAL);
    source.state.loop.resolvedBoundaries = [];
    const restored = towerGame();
    expect(restored.importSave(encodedState(source))).toBe(true);
    expect(restored.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(restored.performAction("act_confront_wizard", "m_present_proof")).toBe(false);
  });

  it("26. safe offline crossing 36h matches live state", () => {
    const live = veteranTestGame();
    live.state.loop.currentRegionId = "wizard_tower_inner";
    proofReady(live);
    setClock(live, 128900);
    expect(live.performAction("act_confront_wizard", "m_present_proof")).toBe(true);
    live.advanceLoop(1200);

    const offline = veteranTestGame();
    offline.state.loop.currentRegionId = "wizard_tower_inner";
    proofReady(offline);
    setClock(offline, 128900);
    expect(offline.performAction("act_confront_wizard", "m_present_proof")).toBe(true);
    offline.state.meta.lastSeenAt = Date.now() - ((1200 / offline.content.balance.timeScale) + 20) * 1000;
    offline.applyOfflineProgress();

    expect(offline.state.loop.worldState.terminal_coupling).toBe(live.state.loop.worldState.terminal_coupling);
    expect(offline.state.loop.doomClock.profileId).toBe(live.state.loop.doomClock.profileId);
    expect(offline.state.loop.inLoopClockSec).toBeCloseTo(TERMINAL, 3);
  });

  it("27. offline exact-tie rescue completion loses", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "wizard_tower_inner";
    proofReady(g);
    const duration = actionDuration(g, "act_confront_wizard", "m_present_proof");
    setClock(g, TERMINAL - duration);
    expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(true);
    g.state.meta.lastSeenAt = Date.now() - ((duration / g.content.balance.timeScale) + 20) * 1000;
    g.applyOfflineProgress();
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(g.state.loop.doomClock.profileId).toBe("catastrophe_uncorrected");
  });

  it("28. proof prerequisites are explicit topics, not an evidence count", () => {
    const g = baseGame();
    const proof = g.content.actions.act_confront_wizard.methods.find((m) => m.id === "m_present_proof")!;
    expect(proof.requirements?.some((c) => c.type === "journalTopicCountAtLeast")).toBe(false);
    expect(proof.requirements?.filter((c) => c.type === "journalTopic").map((c) => c.topicId).sort())
      .toEqual(["evidence_candidate_screening", "evidence_unified_proof", "evidence_vane_authorization"]);
  });

  it("29. candidate and authorization cannot substitute for missing technical proof", () => {
    const g = towerGame();
    addTopics(g, "evidence_candidate_screening", "evidence_vane_authorization");
    const proof = g.content.actions.act_confront_wizard.methods.find((m) => m.id === "m_present_proof")!;
    expect(g.methodAvailable(proof)).toBe(false);
  });

  it("30. explains the force approach before it can be attempted", () => {
    const g = towerGame();
    g.state.persistent.aptitude.evocation.level = 3;
    g.state.persistent.aptitude.manaFusion.level = 2;
    const force = g.content.actions.act_confront_wizard.methods.find((m) => m.id === "m_disrupt_by_force")!;
    expect(g.methodDiscovered(force)).toBe(true);
    expect(g.methodAvailable(force)).toBe(false);
    expect(g.methodBlockedReason(force)).toContain("Study the glyph rings");
    addTopics(g, "evidence_glyph_grammar");
    expect(g.methodBlockedReason(force)).toContain("Life II");
    addTopics(g, "evidence_living_anchor");
    expect(g.methodAvailable(force)).toBe(true);
  });

  it("31. force pays 60 mana", () => {
    const g = towerGame();
    forceReady(g);
    expect(g.performAction("act_confront_wizard", "m_disrupt_by_force")).toBe(true);
    expect(g.state.loop.resources.mana.toNumber()).toBe(40);
  });

  it("32. cancellation refunds nothing", () => {
    const g = towerGame();
    forceReady(g);
    expect(g.performAction("act_confront_wizard", "m_disrupt_by_force")).toBe(true);
    g.cancelTask();
    expect(g.state.loop.resources.mana.toNumber()).toBe(40);
    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
  });

  it("33. 36h interruption suppresses completion grants and events", () => {
    const g = towerGame();
    proofReady(g);
    const duration = actionDuration(g, "act_confront_wizard", "m_present_proof");
    setClock(g, TERMINAL - duration);
    expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(true);
    g.advanceLoop(duration);
    expect(g.state.loop.worldState.confront_mode).toBeUndefined();
    expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(g.state.flags.campaignComplete).not.toBe(true);
  });

  it("34. no Rescue XP, bar, resource, Skill or progress field exists", () => {
    const g = baseGame();
    expect(Object.keys(g.content.resources).some((id) => /rescue/i.test(id))).toBe(false);
    expect(Object.keys(g.content.skills).some((id) => /rescue/i.test(id))).toBe(false);
    expect(Object.keys(g.state.persistent).some((id) => /rescue/i.test(id))).toBe(false);
    expect(Object.keys(g.state.loop).some((id) => /rescue/i.test(id))).toBe(false);
  });

  it("35. raw 129600 truth does not create rescue deadline UI knowledge", () => {
    const g = baseGame();
    const projection = resolveDeadlineProjection(g.state, g.content, "deadline_terminal_coupling");
    expect(projection).toMatchObject({ stage: "unknown", targetSec: null, text: null, exact: false });
  });

  it("36. raw 172800 truth does not create catastrophe UI knowledge", () => {
    const g = baseGame();
    const projection = activeCatastropheDeadlineProjection(g.state, g.content);
    expect(projection).toMatchObject({ stage: "unknown", targetSec: null, text: null, exact: false });
  });

  it("37. first uncorrected expiry teaches the next loop its exact ending", () => {
    const g = baseGame();
    g.advanceLoop(UNCORRECTED);
    const projection = resolveDeadlineProjection(g.state, g.content, "deadline_catastrophe_uncorrected");
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(projection).toMatchObject({ stage: "exact", targetSec: UNCORRECTED, exact: true });
    g.beginNextLoop();
    expect(activeCatastropheDeadlineProjection(g.state, g.content))
      .toMatchObject({ stage: "exact", targetSec: UNCORRECTED });
  });

  it("38. exact terminal Knowledge requires calibration", () => {
    const g = towerGame();
    addTopics(g, "evidence_living_anchor");
    g.state.flags.ritual_layout_memorized = true;
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_terminal_coupling").stage).toBe("approximate");
    performAndFinish(g, "act_calibrate_terminal_mark", "m_calibrate_terminal_mark");
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_terminal_coupling"))
      .toMatchObject({ stage: "exact", targetSec: TERMINAL, exact: true });
  });

  it("39. optional opening calibration corroborates the remembered ending", () => {
    const g = towerGame();
    addTopics(g, "knowledge_catastrophe_uncorrected_observed", "evidence_flow_imbalance");
    g.state.flags.ritual_layout_memorized = true;
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_catastrophe_uncorrected").exact).toBe(true);
    performAndFinish(g, "act_calibrate_opening_catastrophe", "m_calibrate_opening_catastrophe");
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_catastrophe_uncorrected"))
      .toMatchObject({ stage: "exact", targetSec: UNCORRECTED, exact: true });
  });

  it("40. prevention makes the opening forecast historical in the current loop", () => {
    const g = baseGame();
    addTopics(g, "knowledge_catastrophe_uncorrected_observed");
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_catastrophe_uncorrected").stage).toBe("historical");
  });

  it("41. prevention grants zero corrected precision", () => {
    const g = baseGame();
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_catastrophe_corrected"))
      .toMatchObject({ stage: "unknown", targetSec: null, text: null, exact: false });
  });

  it("42. old-window pass grants causal history without revealing 120h", () => {
    const g = baseGame();
    addTopics(g, "knowledge_catastrophe_uncorrected_observed");
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    g.advanceLoop(UNCORRECTED);
    expect(g.state.persistent.journal.topics).toContain("knowledge_old_forecast_invalidated");
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_catastrophe_corrected").stage).toBe("unknown");
  });

  it("43. corrected catastrophe teaches only the corrected profile", () => {
    const g = baseGame();
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    g.advanceLoop(CORRECTED);
    const projection = resolveDeadlineProjection(g.state, g.content, "deadline_catastrophe_corrected");
    expect(projection).toMatchObject({ stage: "exact", targetSec: CORRECTED, exact: true });
  });

  it("44. optional corrected calibration corroborates a witnessed 120h ending", () => {
    const g = baseGame();
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    g.advanceLoop(CORRECTED);
    expect(g.state.persistent.journal.topics).toContain("knowledge_catastrophe_corrected_observed");
    g.beginNextLoop();
    g.activeDialogue = null;
    g.state.loop.pendingDialogue = null;
    g.state.loop.currentRegionId = "wizard_tower_inner";
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    addTopics(g, "evidence_flow_imbalance");
    g.state.flags.ritual_layout_memorized = true;
    performAndFinish(g, "act_calibrate_corrected_catastrophe", "m_calibrate_corrected_catastrophe");
    expect(resolveDeadlineProjection(g.state, g.content, "deadline_catastrophe_corrected"))
      .toMatchObject({ stage: "exact", targetSec: CORRECTED, exact: true });
  });

  it("45. exact 120h Knowledge is inactive on a fresh uncorrected loop", () => {
    const g = baseGame();
    addTopics(g, "knowledge_catastrophe_corrected_observed", "knowledge_catastrophe_corrected_exact");
    g.state.flags.deadline_corrected_exact_known = true;
    const projection = resolveDeadlineProjection(g.state, g.content, "deadline_catastrophe_corrected");
    expect(projection.stage).toBe("historical");
    expect(projection.stage).not.toBe("exact");
  });

  it("46. deadline timestamp projection masks hidden precision", () => {
    const g = baseGame();
    expect(safeDeadlineTimestampText(g.state, g.content, TERMINAL, (sec) => `exact:${sec}`))
      .toBe("time known only approximately");
    expect(safeDeadlineTimestampText(g.state, g.content, 12345, (sec) => `exact:${sec}`))
      .toBe("exact:12345");
  });

  it("47. exact feasibility uses strict less-than", () => {
    const g = baseGame();
    g.state.flags.deadline_terminal_exact_known = true;
    setClock(g, TERMINAL - 1);
    expect(resolveCompletionDeadlineFeasibility(g.state, g.content, "deadline_terminal_coupling", 0.999).succeeds).toBe(true);
    expect(resolveCompletionDeadlineFeasibility(g.state, g.content, "deadline_terminal_coupling", 1).succeeds).toBe(false);
  });

  it("48. save/load preserves unresolved physical state and active work", () => {
    const source = towerGame();
    proofReady(source);
    expect(source.performAction("act_confront_wizard", "m_present_proof")).toBe(true);
    source.advanceLoop(100);
    const remaining = source.state.loop.activeTask?.remainingLoopSec;
    const target = towerGame();
    expect(target.importSave(encodedState(source))).toBe(true);
    expect(target.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(target.state.loop.doomClock.profileId).toBe("catastrophe_uncorrected");
    expect(target.state.loop.activeTask?.remainingLoopSec).toBeCloseTo(remaining ?? 0, 6);
  });

  it("49. save/load preserves prevented plus corrected", () => {
    const source = baseGame();
    transitionLoopState(source.state, source.content, "terminal_coupling", "prevented");
    setClock(source, 100000);
    const target = baseGame();
    expect(target.importSave(encodedState(source))).toBe(true);
    expect(target.state.loop.worldState.terminal_coupling).toBe("prevented");
    expect(target.state.loop.doomClock).toMatchObject({ profileId: "catastrophe_corrected", totalDurationSec: CORRECTED });
  });

  it("50. save/load preserves coupled plus uncorrected", () => {
    const source = baseGame();
    transitionLoopState(source.state, source.content, "terminal_coupling", "coupled");
    setClock(source, 140000);
    source.state.loop.resolvedBoundaries = ["evt_terminal_coupling_deadline"];
    const target = baseGame();
    expect(target.importSave(encodedState(source))).toBe(true);
    expect(target.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(target.state.loop.doomClock.profileId).toBe("catastrophe_uncorrected");
  });

  it("51. next loop resets unresolved plus uncorrected 172800", () => {
    const g = baseGame();
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.state.loop.doomClock).toMatchObject({ profileId: "catastrophe_uncorrected", totalDurationSec: UNCORRECTED, elapsedSec: 0 });
  });

  it("52. physical friend rescue resets", () => {
    const g = baseGame();
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.state.loop.worldState.act1_completed_this_loop).not.toBe(true);
  });

  it("53. Knowledge, Skill/Mastery lineage, Methods and routes persist", () => {
    const g = baseGame();
    addTopics(g, "evidence_unified_proof");
    g.state.persistent.muscleMemory.lifetimeReps.slice11_probe = 7;
    g.state.persistent.progress["skill:swordsmanship:competence"] = 3;
    g.state.flags.skill_shadowstep_known = true;
    g.state.flags.map_known_wizard_tower_outer = true;
    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    expect(g.state.persistent.journal.topics).toContain("evidence_unified_proof");
    expect(g.state.persistent.muscleMemory.lifetimeReps.slice11_probe).toBe(7);
    expect(g.state.persistent.progress["skill:swordsmanship:competence"]).toBe(3);
    expect(g.state.flags.skill_shadowstep_known).toBe(true);
    expect(g.state.flags.map_known_wizard_tower_outer).toBe(true);
  });

  it("54. legacy campaignComplete grants no rescue, Act-1 completion or corrected profile", () => {
    const source = baseGame();
    source.state.flags.campaignComplete = true;
    delete source.state.loop.worldState.terminal_coupling;
    delete (source.state.loop.doomClock as unknown as { profileId?: string }).profileId;
    const target = baseGame();
    expect(target.importSave(encodedState(source))).toBe(true);
    expect(target.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(target.state.loop.doomClock.profileId).toBe("catastrophe_uncorrected");
    expect(target.state.flags.act1_complete).not.toBe(true);
  });

  it("55. legacy save already past 36h becomes coupled before play", () => {
    const source = baseGame();
    delete source.state.loop.worldState.terminal_coupling;
    delete (source.state.loop.doomClock as unknown as { profileId?: string }).profileId;
    setClock(source, 130000);
    source.state.loop.resolvedBoundaries = [];
    const target = baseGame();
    expect(target.importSave(encodedState(source))).toBe(true);
    expect(target.state.loop.worldState.terminal_coupling).toBe("coupled");
    expect(target.state.loop.activeTask).toBeNull();
  });

  it("56. malformed deadline state repairs conservatively and preserves retained progress", () => {
    const source = baseGame();
    addTopics(source, "evidence_unified_proof");
    source.state.persistent.muscleMemory.lifetimeReps.slice11_saved = 9;
    setClock(source, 1000);
    (source.state.loop as unknown as { doomClock: unknown }).doomClock = null;
    const target = baseGame();
    expect(target.importSave(encodedState(source))).toBe(true);
    expect(target.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(target.state.loop.doomClock).toMatchObject({ profileId: "catastrophe_uncorrected", totalDurationSec: UNCORRECTED, elapsedSec: 1000 });
    expect(target.state.persistent.journal.topics).toContain("evidence_unified_proof");
    expect(target.state.persistent.muscleMemory.lifetimeReps.slice11_saved).toBe(9);

    const inconsistent = baseGame();
    inconsistent.state.loop.worldState.terminal_coupling = "prevented";
    inconsistent.state.loop.doomClock.profileId = "catastrophe_uncorrected";
    inconsistent.state.loop.doomClock.totalDurationSec = UNCORRECTED;
    const repaired = baseGame();
    expect(repaired.importSave(encodedState(inconsistent))).toBe(true);
    expect(repaired.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(repaired.state.loop.doomClock.profileId).toBe("catastrophe_uncorrected");
  });

  it("57. camp arrival still does not reveal the tower", () => {
    const g = baseGame();
    const arrival = g.content.storyEvents.find((event) => event.id === "evt_camp_reveal")!;
    expect(arrival.effects.some((effect) => effect.type === "grantJournal" && effect.topicId === "topic_wizard_trail")).toBe(false);
  });

  it("58. command-tent clue still reveals the tower route", () => {
    const g = baseGame();
    g.state.loop.currentRegionId = "bandit_camp";
    g.state.loop.worldState.camp_infiltrated = true;
    performAndFinish(g, "act_search_command_tent", "m_search_command_tent");
    expect(g.state.persistent.journal.topics).toContain("topic_wizard_trail");
    expect(g.state.flags.map_known_wizard_tower_outer).toBe(true);
  });

  it("59. candidate screening proves multiple viable candidates", () => {
    const g = baseGame();
    const text = g.content.journalTopics.evidence_candidate_screening.entryText;
    expect(text).toMatch(/several viable people/i);
    expect(text).toMatch(/not because .* uniquely destined/i);
  });

  it("60. Vane authorization proves knowing lethal choice", () => {
    const g = baseGame();
    const text = g.content.journalTopics.evidence_vane_authorization.entryText;
    expect(text).toMatch(/terminal coupling is lethal/i);
    expect(text).toMatch(/no safe separation/i);
    expect(text).toMatch(/chose to proceed/i);
  });

  it("61. prior kindness and world-saving theory remain present", () => {
    const g = baseGame();
    expect(g.content.loreFragments.lore_vane_kindness).toBeDefined();
    expect(g.content.journalTopics.topic_vane_relief_anchor_theory.entryText).toMatch(/believes/i);
    expect(g.content.journalTopics.topic_vane_relief_anchor_theory.evidenceKind).toBe("theory");
  });

  it("62. flow evidence includes genuine local improvement and model mismatch", () => {
    const g = baseGame();
    const text = g.content.journalTopics.evidence_flow_imbalance.entryText;
    expect(text).toMatch(/genuinely rises/i);
    expect(text).toMatch(/cannot close/i);
  });

  it("63. unified proof falsifies Vane's model without protected cosmology", () => {
    const g = baseGame();
    const text = g.content.journalTopics.evidence_unified_proof.entryText;
    expect(text).toMatch(/falsif/i);
    expect(text).not.toMatch(/prison|imprisoned|true source of magic|entity behind|chosen bloodline/i);
  });

  it("64. rescue does not end the loop", () => {
    const g = towerGame();
    proofReady(g);
    performAndFinish(g, "act_confront_wizard", "m_present_proof");
    expect(g.state.loop.worldState.terminal_coupling).toBe("prevented");
    expect(g.state.loop.ended).toBeNull();
  });

  it("65. old expected window can pass in corrected state", () => {
    const g = baseGame();
    addTopics(g, "knowledge_catastrophe_uncorrected_observed");
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    g.advanceLoop(UNCORRECTED);
    expect(g.state.loop.ended).toBeNull();
    expect(g.state.persistent.journal.topics).toContain("knowledge_old_forecast_invalidated");
  });

  it("66. later corrected catastrophe still happens", () => {
    const g = baseGame();
    transitionLoopState(g.state, g.content, "terminal_coupling", "prevented");
    g.advanceLoop(CORRECTED);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
  });

  it("67. corrected expiry resolves observed then acceleration then Act-1 completion", () => {
    const g = baseGame();
    addTopics(
      g,
      "knowledge_old_forecast_invalidated",
      "evidence_candidate_screening",
      "evidence_vane_authorization",
      "evidence_living_anchor",
      "evidence_flow_imbalance",
      "evidence_unified_proof",
    );
    g.state.persistent.lore.push("lore_vane_kindness");
    const fired = evaluateEvents({
      state: g.state,
      content: g.content,
      showDialogue: () => undefined,
      endLoop: () => undefined,
      grantAptitudeXp: () => undefined,
      grantResource: () => undefined,
      toast: () => undefined,
      playMusicCue: () => undefined,
    }, { kind: "catastropheDeadlineReached", profileId: "catastrophe_corrected" });
    expect(fired).toEqual([
      "evt_catastrophe_corrected_observed",
      "evt_vane_acceleration_proven",
      "evt_act1_complete",
    ]);
    expect(g.state.flags.act1_complete).toBe(true);
  });

  it("68. loreKnown(lore_vane_kindness) is required for Act-1 completion", () => {
    const g = baseGame();
    addTopics(
      g,
      "knowledge_old_forecast_invalidated",
      "knowledge_vane_acceleration_proven",
      "evidence_candidate_screening",
      "evidence_vane_authorization",
      "evidence_living_anchor",
      "evidence_flow_imbalance",
      "evidence_unified_proof",
    );
    const ctx = {
      state: g.state,
      content: g.content,
      showDialogue: () => undefined,
      endLoop: () => undefined,
      grantAptitudeXp: () => undefined,
      grantResource: () => undefined,
      toast: () => undefined,
      playMusicCue: () => undefined,
    };
    evaluateEvents(ctx, { kind: "catastropheDeadlineReached", profileId: "catastrophe_corrected" });
    expect(g.state.flags.act1_complete).not.toBe(true);
    g.state.persistent.lore.push("lore_vane_kindness");
    evaluateEvents(ctx, { kind: "catastropheDeadlineReached", profileId: "catastrophe_corrected" });
    expect(g.state.flags.act1_complete).toBe(true);
  });

  it("69. next loop still takes Wren/Kestrel again", () => {
    const g = towerGame();
    proofReady(g);
    performAndFinish(g, "act_confront_wizard", "m_present_proof");
    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.activeDialogue?.def.id).toBe("dlg_wake");
    expect(g.dialogueLineText()).toMatch(/being taken again|the riders have .* again/i);
  });

  it("70. protected Act-2 mysteries are absent from player-facing Act-1 content", () => {
    const g = baseGame();
    const playerFacing = JSON.stringify({
      actions: Object.values(g.content.actions).map(({ displayName, description }) => ({ displayName, description })),
      dialogues: Object.values(g.content.dialogues),
      lore: Object.values(g.content.loreFragments),
      journal: Object.values(g.content.journalTopics),
    });
    expect(playerFacing).not.toMatch(/imprisoned intelligence|prison topology|true source of magic|entity behind the world|chosen bloodline/i);
  });

  it("71. zero-Mastery cooperative rescue benchmark remains 7260s and feasible", () => {
    const g = baseGame();
    const slip = g.content.actions.act_fight_bandit_sentry.methods.find((method) => method.id === "method_slip_past")!;
    const gate = g.content.actions.act_crack_tower_gate_lock.methods[0];
    const proof = g.content.actions.act_confront_wizard.methods.find((method) => method.id === "m_present_proof")!;
    const edge = (from: string, to: string) => g.content.regions[from].travelEdges.find((candidate) => candidate.toRegionId === to)!.baseTimeCostSec;
    const total =
      slip.baseTimeCostSec +
      edge("amulet_hollow", "forest_path") +
      edge("forest_path", "wizard_tower_outer") +
      gate.baseTimeCostSec +
      edge("wizard_tower_outer", "wizard_tower_inner") +
      proof.baseTimeCostSec;
    expect(total).toBe(7260);
    expect(total).toBeLessThan(TERMINAL);
  });

  it("72. cooperative benchmark Survival drain remains about 5.84 Hydration and 3.92 Satiety", () => {
    const content = baseGame().content;
    const hydration =
      needLossForSeconds(content, "hydration", "Moderate", 660) +
      needLossForSeconds(content, "hydration", "Light", 3600) +
      needLossForSeconds(content, "hydration", "Light", 1800) +
      needLossForSeconds(content, "hydration", "None", 1200);
    const satiety =
      needLossForSeconds(content, "satiety", "Moderate", 660) +
      needLossForSeconds(content, "satiety", "Light", 3600) +
      needLossForSeconds(content, "satiety", "Light", 1800) +
      needLossForSeconds(content, "satiety", "None", 1200);
    expect(hydration).toBeCloseTo(5.84, 2);
    expect(satiety).toBeCloseTo(3.92, 2);
  });

  it("73. force self-funding with two Overchannels remains feasible", () => {
    const g = veteranTestGame();
    g.state.persistent.aptitude.evocation.level = 3;
    g.state.persistent.aptitude.manaFusion.level = 2;
    g.state.persistent.aptitude.manaControl.level = 1;
    g.state.flags.school_evocation_known = true;
    g.state.flags.magic_evocation_tier_2_known = true;
    g.state.flags.magic_evocation_tier_3_known = true;
    g.state.flags.school_manaFusion_known = true;
    g.state.flags.magic_manaFusion_tier_2_known = true;
    g.state.flags.school_manaControl_known = true;
    for (let i = 0; i < 2; i += 1) {
      const duration = actionDuration(g, "act_overchannel", "m_overchannel");
      expect(g.performAction("act_overchannel", "m_overchannel")).toBe(true);
      g.advanceLoop(duration);
    }
    expect(g.state.loop.resources.mana.toNumber()).toBeGreaterThanOrEqual(80);
    g.state.loop.currentRegionId = "wizard_tower_inner";
    addTopics(g, "evidence_glyph_grammar", "evidence_living_anchor");
    const force = g.content.actions.act_confront_wizard.methods.find(
      (method) => method.id === "m_disrupt_by_force",
    )!;
    expect(g.state.loop.ended, "force benchmark loop must still be alive").toBeNull();
    expect(g.state.loop.activeTask, "force benchmark must not retain prior work").toBeNull();
    expect(g.state.loop.health, "force benchmark must remain physically alive").toBeGreaterThan(0);
    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.methodDiscovered(force), "force Method should be discovered").toBe(true);
    expect(g.methodAvailable(force), "force Method requirements should pass").toBe(true);
    expect(g.canAffordMethod(force), "two Overchannels should fund 60 mana").toBe(true);
    performAndFinish(g, "act_confront_wizard", "m_disrupt_by_force");
    expect(g.state.loop.worldState.terminal_coupling).toBe("prevented");
    expect(g.state.loop.resources.mana.toNumber()).toBeGreaterThanOrEqual(20);
  });

  it("74. Back Lanes compose without changing deadlines", () => {
    const g = veteranTestGame();
    addTopics(g, "poi_bellhollow_back_lanes");
    g.state.flags.map_known_village_bellhollow = true;
    const edge = g.content.regions.amulet_hollow.travelEdges.find((candidate) => candidate.toRegionId === "village_bellhollow")!;
    expect(resolveTravelEdgeTime(g.state, g.content, edge, "amulet_hollow").baseTimeCostSec).toBe(900);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(UNCORRECTED);
  });

  it("75. Maren treatment composes without changing deadlines", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";
    g.state.loop.health = 50;
    const before = g.state.loop.doomClock.totalDurationSec;
    const action = g.content.actions.act_maren_treat_wounds;
    expect(action).toBeDefined();
    const method = action.methods[0];
    if (g.performAction(action.id, method.id)) {
      g.advanceLoop(actionDuration(g, action.id, method.id));
    }
    expect(g.state.loop.doomClock.totalDurationSec).toBe(before);
  });

  it("76. sentry alternate Methods remain functional", () => {
    const g = veteranTestGame();
    const action = g.content.actions.act_fight_bandit_sentry;
    g.state.loop.worldState.has_sword = true;
    g.state.flags.school_evocation_known = true;
    g.state.persistent.aptitude.evocation.level = 1;
    g.state.loop.resources.mana = D(100);
    addTopics(g, "poi_hollow_west_watch");
    g.state.flags.skill_shadowstep_known = true;
    for (const id of ["method_sword", "method_evocation", "method_slip_past"]) {
      const method = action.methods.find((candidate) => candidate.id === id)!;
      expect(g.methodAvailable(method), id).toBe(true);
    }
  });

  it("77. finite exact Mastery remains finite", () => {
    expect(Number.isFinite(masterySpeedFromReps(1_000_000))).toBe(true);
    expect(masterySpeedFromReps(1_000_000)).toBeLessThanOrEqual(6);
  });

  it("78. Swordsmanship plateau and teacher lineage remain authored", () => {
    const g = baseGame();
    const sword = g.content.skills.swordsmanship;
    expect(sword).toBeDefined();
    const training = g.content.actions.act_train_swordplay.methods[0];
    expect(training.skillRelationship?.skillId).toBe("swordsmanship");
    const teacher = g.content.actions.act_learn_measure_and_recovery_from_serah;
    expect(JSON.stringify(teacher)).toContain("swordsmanship");
    const teacherCompletion = g.content.storyEvents.find(
      (event) =>
        event.trigger.type === "actionPerformed" &&
        event.trigger.actionId === "act_learn_measure_and_recovery_from_serah",
    );
    expect(teacherCompletion).toBeDefined();
    expect(
      teacherCompletion?.effects.some(
        (effect) =>
          effect.type === "raiseSkillCeilingAtLeast" &&
          effect.skillId === "swordsmanship" &&
          effect.value === 50,
      ),
    ).toBe(true);
  });

  it("79. Health, Hydration, Satiety and auto-supply contracts remain intact", () => {
    const g = baseGame();
    expect(g.content.balance.survival.needMax).toBe(100);
    expect(g.content.balance.survival.hydration.baseDrainPerHour).toBe(3);
    expect(g.content.balance.survival.satiety.baseDrainPerHour).toBe(2);
    expect(g.content.resources.water_portion.survival).toMatchObject({ need: "hydration", usePolicy: "routine" });
    expect(g.content.resources.food_ration.survival).toMatchObject({ need: "satiety", usePolicy: "routine" });
  });
});

import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import { D } from "../src/engine/num";
import { explorationActionId, explorationProgress } from "../src/engine/modifiers";
import { serializeGameState } from "../src/engine/serialize";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";

function huntGame() {
  const g = veteranTestGame();
  g.endLoop("voluntary_reset");
  g.beginNextLoop();
  skipDialogue(g);
  return g;
}

function encodedState(g: ReturnType<typeof huntGame>): string {
  return Buffer.from(serializeGameState(g.state), "utf8").toString("base64");
}

function triggerKidnappingDuringSearch(g: ReturnType<typeof newTestGame>): void {
  while (2700 - g.state.loop.inLoopClockSec > 420) {
    expect(g.performAction("act_walk_with_wren", "m_walk")).toBe(true);
    g.advanceLoop(300);
    skipDialogue(g);
  }

  const untilRaid = 2700 - g.state.loop.inLoopClockSec;
  expect(untilRaid).toBeGreaterThan(0);
  expect(untilRaid).toBeLessThanOrEqual(420);
  expect(g.performAction("act_search_hedgerow", "m_search_hedge")).toBe(true);
  expect(g.state.loop.activeTask?.id).toBe("act_search_hedgerow");
  g.advanceLoop(untilRaid);
}

function finishActiveTask(g: ReturnType<typeof newTestGame>): void {
  const remaining = g.state.loop.activeTask?.remainingLoopSec;
  expect(remaining).toBeTypeOf("number");
  expect(remaining).toBeGreaterThan(0);
  g.advanceLoop(remaining!);
  skipDialogue(g);
}

function followProductionChaseToHollow(g: ReturnType<typeof newTestGame>): void {
  expect(g.performAction("act_follow_bandits", "m_follow")).toBe(true);
  finishActiveTask(g);

  for (const regionId of ["orchard_gate", "briar_lane", "creek_ford"] as const) {
    expect(g.travelTo(regionId)).toBe(true);
    finishActiveTask(g);
  }
  expect(g.performAction("act_read_creek_trail", "m_read_creek")).toBe(true);
  finishActiveTask(g);
  for (const regionId of ["fallen_oak", "amulet_hollow"] as const) {
    expect(g.travelTo(regionId)).toBe(true);
    finishActiveTask(g);
  }
  expect(g.state.loop.currentRegionId).toBe("amulet_hollow");
}

describe("Hollow opening sentry hunt", () => {
  it("exercises the production opening from kidnapping through Hide, sword retrieval, and pre-emptive sentry combat", () => {
    const g = newTestGame();
    g.selectGender("boy");
    skipDialogue(g);

    triggerKidnappingDuringSearch(g);

    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.worldState.raid_happened).toBe(true);
    followProductionChaseToHollow(g);

    expect(g.performAction("act_search_hollow", "m_search")).toBe(true);
    g.advanceLoop(600);
    skipDialogue(g);
    expect(g.performAction("act_wear_amulet", "m_wear")).toBe(true);
    g.advanceLoop(120);
    skipDialogue(g);

    expect(g.state.flags.wore_amulet_once).toBe(true);
    expect(g.state.loop.worldState["engine:scheduledBoundary:hollow_sentry_first_search"]).toBeTypeOf("number");
    expect(g.performAction("act_hide_in_hollow", "m_hide")).toBe(true);
    g.advanceLoop(1200);
    expect(g.performAction("act_scavenge_sword", "m_scavenge")).toBe(true);
    g.advanceLoop(900);

    expect(g.state.loop.worldState.sentry_first_pass_avoided).toBe(true);
    expect(g.state.loop.worldState.has_sword).toBe(true);
    expect(g.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    expect(g.state.loop.ended).toBeNull();
  });

  it("interrupts an ordinary orchard action exactly when the kidnapping starts", () => {
    const g = newTestGame();
    g.selectGender("boy");
    skipDialogue(g);

    triggerKidnappingDuringSearch(g);

    expect(g.state.loop.inLoopClockSec).toBeCloseTo(2700, 6);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.worldState.raid_happened).toBe(true);
    expect(g.state.flags.found_orchard_herbs).not.toBe(true);
    expect(g.state.loop.worldState.done_act_search_hedgerow).not.toBe(true);
    expect(g.state.loop.unlockedActions).toContain("act_follow_bandits");
  });

  it("turns completed Hide into the legitimate first campsite discovery, then lets the player retrieve the physical sword", () => {
    const g = huntGame();

    expect(g.visibleActions().map((action) => action.id)).not.toContain("act_scavenge_sword");
    expect(g.performAction("act_hide_in_hollow", "m_hide")).toBe(true);
    g.advanceLoop(1200);

    expect(g.state.loop.worldState.hidden).toBe(true);
    expect(g.state.flags.hollow_campsite_known).toBe(true);
    expect(g.state.persistent.journal.topics).toContain("poi_hollow_campsite");
    expect(g.visibleActions().map((action) => action.id)).toContain("act_scavenge_sword");

    expect(g.performAction("act_scavenge_sword", "m_scavenge")).toBe(true);
    g.advanceLoop(900);

    expect(g.state.loop.worldState.sentry_first_pass_avoided).toBe(true);
    expect(g.state.loop.worldState.has_sword).toBe(true);
    expect(g.state.flags.known_old_campsite_sword).toBe(true);

    expect(g.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    g.advanceLoop(600);

    expect(g.state.loop.ended).toBeNull();
    expect(g.state.loop.activeTask).toMatchObject({
      kind: "action",
      id: "act_fight_bandit_sentry",
      methodId: "method_sword",
    });
    expect(g.state.loop.worldState["engine:scheduledBoundary:hollow_sentry_final_search"]).toBeUndefined();
  });

  it("kills an unprepared protagonist at the first pass and interrupts completion-only exploration rewards", () => {
    const g = huntGame();
    const explore = explorationActionId("amulet_hollow");

    expect(g.performAction(explore)).toBe(true);
    g.advanceLoop(1500);

    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.summary?.headline).toMatch(/sentry finds you unarmed/i);
    expect(g.state.loop.activeTask).toBeNull();
    // Interrupted work retains the ground actually walked; the sentry still
    // kills at the same boundary, and no full-sweep rewards are awarded.
    expect(explorationProgress(g.state, "amulet_hollow")).toBeGreaterThan(0);
    expect(explorationProgress(g.state, "amulet_hollow")).toBeLessThan(10);
  });

  it("does not award Hide protection when the first boundary interrupts Hide before completion", () => {
    const g = huntGame();
    const explore = explorationActionId("amulet_hollow");
    expect(g.performAction(explore)).toBe(true);
    g.advanceLoop(400);
    g.cancelTask();
    expect(g.performAction("act_hide_in_hollow", "m_hide")).toBe(true);

    g.advanceLoop(1100);

    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.loop.worldState.hidden).not.toBe(true);
    expect(g.state.flags.hollow_campsite_known).not.toBe(true);
  });

  it("makes Hide buy exactly one pass; the final pass still finds an unresolved protagonist", () => {
    const g = huntGame();
    expect(g.performAction("act_hide_in_hollow", "m_hide")).toBe(true);
    g.advanceLoop(1200);
    const explore = explorationActionId("amulet_hollow");
    expect(g.performAction(explore)).toBe(true);
    g.advanceLoop(300);

    expect(g.state.loop.ended).toBeNull();
    expect(g.state.loop.worldState.sentry_first_pass_avoided).toBe(true);

    g.advanceLoop(1200);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.summary?.headline).toMatch(/without a usable defense/i);
  });

  it("forces the existing encounter instead of auto-killing an armed protagonist", () => {
    const g = huntGame();
    g.state.loop.worldState.has_sword = true;
    const explore = explorationActionId("amulet_hollow");
    expect(g.performAction(explore)).toBe(true);

    g.advanceLoop(1500);

    expect(g.state.loop.ended).toBeNull();
    expect(g.visibleActions().map((action) => action.id)).toEqual(["act_fight_bandit_sentry"]);
    expect(g.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    g.cancelTask();
    expect(g.state.loop.activeTask).toMatchObject({
      kind: "action",
      id: "act_fight_bandit_sentry",
    });
  });

  it("preserves the legitimate Slip Past Method and makes later hunt boundaries no-op after resolution", () => {
    const g = huntGame();
    g.state.flags.skill_shadowstep_known = true;
    g.state.persistent.journal.topics.push("poi_hollow_west_watch");
    const explore = explorationActionId("amulet_hollow");
    expect(g.performAction(explore)).toBe(true);

    g.advanceLoop(1500);
    expect(g.state.loop.ended).toBeNull();
    expect(g.performAction("act_fight_bandit_sentry", "method_slip_past")).toBe(true);
    g.advanceLoop(660);

    expect(g.state.loop.worldState.sentry_down).toBe(true);
    expect(g.state.loop.worldState.sentry_hunt_active).toBe(false);
    expect(g.state.loop.worldState.path_open).toBe(true);
    expect(g.state.loop.worldState["engine:forcedActionId"]).toBeUndefined();
    expect(g.performAction("act_hide_in_hollow", "m_hide")).toBe(false);

    g.advanceLoop(540);
    expect(g.state.loop.ended).toBeNull();
    expect(g.travelTo("forest_path")).toBe(true);
  });

  it("intercepts an unresolved attempt to leave the Hollow instead of letting the hunt expire elsewhere", () => {
    const g = huntGame();
    g.state.loop.worldState.has_sword = true;
    g.state.flags.map_known_village_bellhollow = true;
    if (!g.state.persistent.unlockedRegions.includes("village_bellhollow")) {
      g.state.persistent.unlockedRegions.push("village_bellhollow");
    }

    expect(g.travelTo("village_bellhollow")).toBe(false);

    expect(g.state.loop.currentRegionId).toBe("amulet_hollow");
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.forcedAction()?.id).toBe("act_fight_bandit_sentry");
    expect(g.state.loop.worldState.sentry_engaged).toBe(true);
    expect(g.visibleActions().map((action) => action.id)).toEqual(["act_fight_bandit_sentry"]);
    expect(g.state.loop.worldState["engine:scheduledBoundary:hollow_sentry_final_search"]).toBeTypeOf("number");

    expect(g.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
  });

  it("keeps proactive cancellable Evocation cancellable without turning disengagement into safety", () => {
    const g = huntGame();
    g.state.flags.school_evocation_known = true;
    g.state.persistent.aptitude.evocation.level = 1;
    g.state.loop.resources.mana = D(20);

    expect(g.state.loop.worldState.sentry_hunt_active).toBe(true);
    expect(g.performAction("act_fight_bandit_sentry", "method_evocation")).toBe(true);
    g.advanceLoop(30);
    const manaAfterStart = g.state.loop.resources.mana.toNumber();
    g.cancelTask();

    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.resources.mana.toNumber()).toBe(manaAfterStart);
    expect(g.state.loop.worldState.sentry_engaged).toBe(false);
    expect(g.state.loop.worldState["engine:forcedActionId"]).toBe("act_fight_bandit_sentry");
    expect(g.visibleActions().map((action) => action.id)).toEqual(["act_fight_bandit_sentry"]);
    expect(g.performAction("act_fight_bandit_sentry", "method_evocation")).toBe(true);
  });

  it("does not let a forced Evocation cancellation abandon the active encounter", () => {
    const g = huntGame();
    g.state.flags.school_evocation_known = true;
    g.state.persistent.aptitude.evocation.level = 1;
    g.state.loop.resources.mana = D(20);
    const explore = explorationActionId("amulet_hollow");
    expect(g.performAction(explore)).toBe(true);

    g.advanceLoop(1500);
    expect(g.state.loop.ended).toBeNull();
    expect(g.performAction("act_fight_bandit_sentry", "method_evocation")).toBe(true);
    g.advanceLoop(30);
    const remaining = g.state.loop.activeTask?.remainingLoopSec;
    g.cancelTask();

    expect(g.state.loop.activeTask).toMatchObject({
      kind: "action",
      id: "act_fight_bandit_sentry",
      methodId: "method_evocation",
      remainingLoopSec: remaining,
    });
  });

  it("resets physical sword/hunt state while retaining legitimate campsite and sword-location knowledge", () => {
    const g = huntGame();
    expect(g.performAction("act_hide_in_hollow", "m_hide")).toBe(true);
    g.advanceLoop(1200);
    expect(g.performAction("act_scavenge_sword", "m_scavenge")).toBe(true);
    g.advanceLoop(900);
    expect(g.state.loop.worldState.has_sword).toBe(true);

    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    skipDialogue(g);

    expect(g.state.loop.worldState.has_sword).not.toBe(true);
    expect(g.state.loop.worldState.hidden).not.toBe(true);
    expect(g.state.loop.worldState.sentry_down).not.toBe(true);
    expect(g.state.loop.worldState.sentry_hunt_active).toBe(true);
    expect(g.state.flags.hollow_campsite_known).toBe(true);
    expect(g.state.flags.known_old_campsite_sword).toBe(true);
    expect(g.visibleActions().map((action) => action.id)).toContain("act_get_known_sword");
    expect(g.state.loop.worldState["engine:scheduledBoundary:hollow_sentry_first_search"]).toBeTypeOf("number");
  });

  it("preserves scheduled hunt boundaries across save/load", () => {
    const source = huntGame();
    const explore = explorationActionId("amulet_hollow");
    expect(source.performAction(explore)).toBe(true);
    source.advanceLoop(1400);

    const target = newTestGame();
    expect(target.importSave(encodedState(source))).toBe(true);
    target.advanceLoop(100);

    expect(target.state.loop.ended?.cause).toBe("death");
    expect(target.summary?.headline).toMatch(/sentry finds you unarmed/i);
  });

  it("stops an old post-victory Hide on load and allows hiding when the hunt returns", () => {
    const g = huntGame();
    expect(g.performAction("act_hide_in_hollow", "m_hide")).toBe(true);
    // The previous version allowed this task to start after winning the fight.
    Object.assign(g.state.loop.worldState, { sentry_down: true, sentry_hunt_active: false, path_open: true });
    expect(g.importSave(encodedState(g))).toBe(true);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.worldState.hidden).not.toBe(true);
    expect(g.state.flags.hollow_campsite_known).not.toBe(true);
    expect(g.performAction("act_hide_in_hollow", "m_hide")).toBe(false);
    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    expect(g.performAction("act_hide_in_hollow", "m_hide")).toBe(true);
  });

  it("does not let offline progress advance an ordinary task past a scheduled hunt boundary", () => {
    const g = huntGame();
    const explore = explorationActionId("amulet_hollow");
    expect(g.performAction(explore)).toBe(true);

    const realSecondsToCross = 1600 / g.content.balance.timeScale + 20;
    g.state.meta.lastSeenAt = Date.now() - realSecondsToCross * 1000;
    g.applyOfflineProgress();

    expect(g.state.loop.inLoopClockSec).toBeCloseTo(1500, 3);
    expect(g.state.loop.ended?.cause).toBe("death");
    // Interrupted work retains the ground actually walked; the sentry still
    // kills at the same boundary, and no full-sweep rewards are awarded.
    expect(explorationProgress(g.state, "amulet_hollow")).toBeGreaterThan(0);
    expect(explorationProgress(g.state, "amulet_hollow")).toBeLessThan(10);
  });
});

import { describe, expect, it } from "vitest";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";
import { createLoopState } from "../src/engine/LoopManager";
import {
  depositCap,
  depositRemaining,
  effectiveActionTimeSec,
  searchesThisLoop,
} from "../src/engine/modifiers";

/** Run an action to completion, clearing any dialogue it opens. */
function doAction(g: ReturnType<typeof newTestGame>, actionId: string, methodId?: string): boolean {
  if (!g.performAction(actionId, methodId)) return false;
  const task = g.state.loop.activeTask!;
  g.advanceLoop(task.remainingLoopSec + 1);
  skipDialogue(g);
  return true;
}

describe("search before gather", () => {
  it("hides gathering until the ground has been searched, then reveals it", () => {
    const g = veteranTestGame();
    // The grandfather event only fires for saves that already knew the Hollow;
    // a state that has never searched starts with the clue unset.
    g.state.flags["found_hollow_herbs"] = false;

    expect(g.visibleActions().map((a) => a.id)).not.toContain("act_forage_herbs");
    expect(g.performAction("act_forage_herbs")).toBe(false);

    expect(doAction(g, "act_search_hollow_herbs")).toBe(true);

    expect(g.state.flags["found_hollow_herbs"]).toBe(true);
    expect(g.visibleActions().map((a) => a.id)).toContain("act_forage_herbs");
  });

  it("raises this loop's cap by capPerSearch on each search", () => {
    const g = veteranTestGame();
    const dep = g.content.deposits["dep_hollow_herbs"];

    const base = depositCap(g.state, g.content, "dep_hollow_herbs");
    expect(base).toBe(dep.baseCapPerLoop);

    doAction(g, "act_search_hollow_herbs");
    expect(searchesThisLoop(g.state, "dep_hollow_herbs")).toBe(1);
    expect(depositCap(g.state, g.content, "dep_hollow_herbs")).toBe(
      dep.baseCapPerLoop + dep.capPerSearch
    );

    doAction(g, "act_search_hollow_herbs");
    expect(depositCap(g.state, g.content, "dep_hollow_herbs")).toBe(
      dep.baseCapPerLoop + dep.capPerSearch * 2
    );
  });

  it("makes each further search this loop cost more than the last", () => {
    const g = veteranTestGame();
    const action = g.content.actions["act_search_hollow_herbs"];
    const method = action.methods[0];
    const growth = g.content.balance.search.timeGrowth;

    const first = effectiveActionTimeSec(g.state, g.content, action, method);
    doAction(g, "act_search_hollow_herbs");
    const second = effectiveActionTimeSec(g.state, g.content, action, method);
    doAction(g, "act_search_hollow_herbs");
    const third = effectiveActionTimeSec(g.state, g.content, action, method);

    expect(second).toBeCloseTo(first * growth, 5);
    expect(third).toBeCloseTo(first * growth * growth, 5);
  });

  it("stops giving once the loop's cap is drawn down, and says so", () => {
    const g = veteranTestGame();
    doAction(g, "act_search_hollow_herbs");

    const cap = depositCap(g.state, g.content, "dep_hollow_herbs");
    let guard = 0;
    while (depositRemaining(g.state, g.content, "dep_hollow_herbs") > 0 && guard++ < 50) {
      expect(doAction(g, "act_forage_herbs")).toBe(true);
    }

    // Everything the patch held, and not one unit more.
    expect(g.state.loop.resources["herbs"].toNumber()).toBeCloseTo(cap, 5);
    expect(depositRemaining(g.state, g.content, "dep_hollow_herbs")).toBe(0);

    // Exhausted: blocked with a reason rather than silently yielding nothing.
    expect(g.actionReady(g.content.actions["act_forage_herbs"])).toBe(false);
    expect(g.actionBlockedReason(g.content.actions["act_forage_herbs"])).toMatch(/search again/i);
    expect(g.performAction("act_forage_herbs")).toBe(false);
  });

  it("caps the ground, not the gatherer: yield upgrades empty a patch faster, not deeper", () => {
    const g = veteranTestGame();
    // mm_keen_eyes multiplies herb yield; the cap must still hold.
    g.state.persistent.muscleMemory.upgrades["mm_keen_eyes"] = 3;
    doAction(g, "act_search_hollow_herbs");
    const cap = depositCap(g.state, g.content, "dep_hollow_herbs");

    let guard = 0;
    while (depositRemaining(g.state, g.content, "dep_hollow_herbs") > 0 && guard++ < 50) {
      doAction(g, "act_forage_herbs");
    }
    expect(g.state.loop.resources["herbs"].toNumber()).toBeCloseTo(cap, 5);
    expect(guard).toBeLessThan(cap); // fewer trips than an unupgraded player needs
  });

  it("refuses to keep searching the same ground forever within one loop", () => {
    const g = veteranTestGame();
    const max = g.content.deposits["dep_hollow_herbs"].maxSearchesPerLoop!;
    for (let i = 0; i < max; i++) expect(doAction(g, "act_search_hollow_herbs")).toBe(true);

    expect(g.actionReady(g.content.actions["act_search_hollow_herbs"])).toBe(false);
    expect(g.performAction("act_search_hollow_herbs")).toBe(false);
  });

  it("resets the cap every loop but keeps the discovery forever", () => {
    const g = veteranTestGame();
    doAction(g, "act_search_hollow_herbs");
    doAction(g, "act_forage_herbs");
    expect(searchesThisLoop(g.state, "dep_hollow_herbs")).toBe(1);
    expect(g.state.loop.takenThisLoop["dep_hollow_herbs"]).toBeGreaterThan(0);

    g.state.loop = createLoopState(g.state, g.content, 3);

    // The loop's ledgers are wiped...
    expect(g.state.loop.searchesThisLoop).toEqual({});
    expect(g.state.loop.takenThisLoop).toEqual({});
    // ...but the clue is established: you go straight to gathering next loop.
    expect(g.state.flags["found_hollow_herbs"]).toBe(true);
    expect(g.visibleActions().map((a) => a.id)).toContain("act_forage_herbs");
    expect(depositRemaining(g.state, g.content, "dep_hollow_herbs")).toBe(
      g.content.deposits["dep_hollow_herbs"].baseCapPerLoop
    );
  });

  it("makes a player who was taught in the prologue search the Hollow themselves", () => {
    // Fresh playthrough: the prologue happened, so the lesson has landed and
    // the Hollow is new ground. No free discovery.
    const g = veteranTestGame();
    g.state.flags["prologue_played"] = true;

    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    skipDialogue(g);

    expect(g.state.flags["found_hollow_herbs"]).toBeFalsy();
    const ids = g.visibleActions().map((a) => a.id);
    expect(ids).toContain("act_search_hollow_herbs");
    expect(ids).not.toContain("act_forage_herbs");
  });

  it("grandfathers players who already knew the Hollow before deposits existed", () => {
    // A save from before this mechanic: veteran looper, no discovery flags,
    // and no record of ever having played the prologue.
    const g = veteranTestGame();
    expect(g.state.flags["found_hollow_herbs"]).toBeUndefined();

    g.endLoop("voluntary_reset");
    g.beginNextLoop(); // fires loopStart -> evt_known_ground
    skipDialogue(g);

    expect(g.state.flags["found_hollow_herbs"]).toBe(true);
    expect(g.state.flags["found_hollow_wood"]).toBe(true);
    // They keep the buttons they had, and gain the option to search for more.
    const ids = g.visibleActions().map((a) => a.id);
    expect(ids).toContain("act_forage_herbs");
    expect(ids).toContain("act_search_hollow_herbs");
  });
});

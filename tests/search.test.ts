import { describe, expect, it } from "vitest";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";
import { createLoopState } from "../src/engine/LoopManager";
import {
  depositCap,
  depositRemaining,
  effectiveActionTimeSec,
  searchesThisLoop,
} from "../src/engine/modifiers";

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

  it("makes deeper searches cost more, while practice softens the authored penalty", () => {
    const g = veteranTestGame();
    const action = g.content.actions["act_search_hollow_herbs"];
    const method = action.methods[0];
    const growth = g.content.balance.search.timeGrowth;

    const first = effectiveActionTimeSec(g.state, g.content, action, method);
    doAction(g, "act_search_hollow_herbs");
    const second = effectiveActionTimeSec(g.state, g.content, action, method);
    doAction(g, "act_search_hollow_herbs");
    const third = effectiveActionTimeSec(g.state, g.content, action, method);

    expect(second).toBeGreaterThan(first);
    expect(third).toBeGreaterThan(second);
    // It is still cheaper than blindly applying the search-depth penalty,
    // because the player is simultaneously becoming better at searching.
    expect(second).toBeLessThan(first * growth);
    expect(third).toBeLessThan(first * growth * growth);
  });

  it("stops giving once the loop's cap is drawn down, and says so", () => {
    const g = veteranTestGame();
    doAction(g, "act_search_hollow_herbs");

    const cap = depositCap(g.state, g.content, "dep_hollow_herbs");
    let guard = 0;
    while (depositRemaining(g.state, g.content, "dep_hollow_herbs") > 0 && guard++ < 50) {
      expect(doAction(g, "act_forage_herbs")).toBe(true);
    }

    expect(g.state.loop.resources["herbs"].toNumber()).toBeCloseTo(cap, 5);
    expect(depositRemaining(g.state, g.content, "dep_hollow_herbs")).toBe(0);

    expect(g.actionReady(g.content.actions["act_forage_herbs"])).toBe(false);
    expect(g.actionBlockedReason(g.content.actions["act_forage_herbs"])).toMatch(/search again/i);
    expect(g.performAction("act_forage_herbs")).toBe(false);
  });

  it("makes gathering faster through practice without inventing extra herbs", () => {
    const g = veteranTestGame();
    doAction(g, "act_search_hollow_herbs");
    const cap = depositCap(g.state, g.content, "dep_hollow_herbs");
    const gather = g.content.actions["act_forage_herbs"];
    const method = gather.methods[0];

    const before = effectiveActionTimeSec(g.state, g.content, gather, method);
    expect(doAction(g, "act_forage_herbs")).toBe(true);
    const after = effectiveActionTimeSec(g.state, g.content, gather, method);
    expect(after).toBeLessThan(before);

    let guard = 1;
    while (depositRemaining(g.state, g.content, "dep_hollow_herbs") > 0 && guard++ < 50) {
      doAction(g, "act_forage_herbs");
    }
    expect(g.state.loop.resources["herbs"].toNumber()).toBeCloseTo(cap, 5);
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

    expect(g.state.loop.searchesThisLoop).toEqual({});
    expect(g.state.loop.takenThisLoop).toEqual({});
    expect(g.state.flags["found_hollow_herbs"]).toBe(true);
    expect(g.visibleActions().map((a) => a.id)).toContain("act_forage_herbs");
    expect(depositRemaining(g.state, g.content, "dep_hollow_herbs")).toBe(
      g.content.deposits["dep_hollow_herbs"].baseCapPerLoop
    );
  });

  it("makes a player who was taught in the prologue search the Hollow themselves", () => {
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
    const g = veteranTestGame();
    expect(g.state.flags["found_hollow_herbs"]).toBeUndefined();

    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    skipDialogue(g);

    expect(g.state.flags["found_hollow_herbs"]).toBe(true);
    expect(g.state.flags["found_hollow_wood"]).toBe(true);
    const ids = g.visibleActions().map((a) => a.id);
    expect(ids).toContain("act_forage_herbs");
    expect(ids).toContain("act_search_hollow_herbs");
  });
});

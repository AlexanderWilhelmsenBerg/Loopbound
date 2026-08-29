import { describe, expect, it } from "vitest";
import { Game } from "../src/engine/Game";
import { loadContent } from "../src/content";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import { mmPointsForAction } from "../src/engine/LoopManager";
import { D } from "../src/engine/num";

/** Regression cover for the correctness audit. Each case reproduces the
 *  original failure, not just the shape of the fix. */
describe("audit regressions", () => {
  it("a malformed import is rejected without wedging the live engine", () => {
    const g = veteranTestGame();
    const good = g.state;
    // Valid JSON, wrong shape — the exact class of blob that used to be
    // installed as this.state and then throw, leaving the tick loop broken.
    const junk = btoa(unescape(encodeURIComponent(JSON.stringify({ version: 1 }))));

    expect(g.importSave(junk)).toBe(false);
    // The engine still holds the state it had, and still runs.
    expect(g.state).toBe(good);
    expect(() => g.advanceLoop(100)).not.toThrow();
    expect(g.state.loop.doomClock.elapsedSec).toBeGreaterThan(0);
  });

  it("a save with a garbled lastSeenAt cannot NaN-poison the doom clock", () => {
    const g = veteranTestGame();
    const raw = JSON.parse(serializeGameState(g.state));
    delete raw.meta.lastSeenAt;

    const restored = deserializeGameState(JSON.stringify(raw));
    expect(Number.isFinite(restored.meta.lastSeenAt)).toBe(true);

    const g2 = new Game(loadContent());
    g2.state = restored;
    g2.applyOfflineProgress();
    expect(Number.isFinite(g2.state.loop.doomClock.elapsedSec)).toBe(true);

    // The loop must still be able to end.
    g2.advanceLoop(g2.state.loop.doomClock.totalDurationSec + 10);
    expect(g2.state.loop.ended?.cause).toBe("doom_clock_expired");
  });

  it("repair clamps a hostile textScale instead of applying it to the page", () => {
    const g = veteranTestGame();
    const raw = JSON.parse(serializeGameState(g.state));
    raw.settings.textScale = 999;
    expect(deserializeGameState(JSON.stringify(raw)).settings.textScale).toBeLessThanOrEqual(2);

    raw.settings.textScale = -1;
    expect(deserializeGameState(JSON.stringify(raw)).settings.textScale).toBeGreaterThanOrEqual(0.7);
  });

  it("a save from a newer build is clamped rather than trusted as-is", () => {
    const g = veteranTestGame();
    const raw = JSON.parse(serializeGameState(g.state));
    raw.version = 999;
    const restored = deserializeGameState(JSON.stringify(raw));
    expect(restored.version).toBe(1);
    expect(restored.loop).toBeDefined();
  });

  it("aptitude XP for a school the save predates does not stall the simulation", () => {
    const g = veteranTestGame();
    // Simulate a save written before this school existed.
    delete (g.state.persistent.aptitude as Record<string, unknown>)["evocation"];
    delete (g.state.loop.xpGainedThisLoop as Record<string, unknown>)["evocation"];

    expect(() => g.grantAptitudeXp("evocation", 10, "appliedUse")).not.toThrow();
    expect(g.state.persistent.aptitude["evocation"].xp.gt(0)).toBe(true);

    // The tick keeps running afterwards — the original bug stopped generators
    // and timed events silently from this point on.
    g.advanceLoop(100);
    expect(g.state.loop.inLoopClockSec).toBeGreaterThan(0);
  });

  it("the in-loop clock never overshoots the doom deadline", () => {
    const g = veteranTestGame();
    const total = g.state.loop.doomClock.totalDurationSec;
    g.advanceLoop(total + 5000); // a frame hitch at 60x
    expect(g.state.loop.inLoopClockSec).toBeLessThanOrEqual(total);
    expect(g.state.loop.doomClock.elapsedSec).toBe(total);
  });

  it("a generator boost cannot be re-stamped into permanent uptime", () => {
    const g = veteranTestGame();
    const genId = "gen_mana_well";
    g.state.loop.generators[genId] = { owned: 1, boostUntilLoopSec: 0 };

    g.boostGenerator(genId);
    const until = g.state.loop.generators[genId].boostUntilLoopSec;
    expect(until).toBeGreaterThan(0);

    // Clicking again inside the window must not extend it.
    g.advanceLoop(10);
    g.boostGenerator(genId);
    expect(g.state.loop.generators[genId].boostUntilLoopSec).toBe(until);

    // Once it lapses, it can be used again.
    g.advanceLoop(until + 10);
    g.boostGenerator(genId);
    expect(g.state.loop.generators[genId].boostUntilLoopSec).toBeGreaterThan(until);
  });

  it("muscle-memory lifetime diminishing returns keep biting at high rep counts", () => {
    const content = loadContent();
    const rookie = mmPointsForAction(4, 0, content);
    const veteran = mmPointsForAction(4, 6_000, content);
    const ancient = mmPointsForAction(4, 60_000, content);

    expect(rookie.gt(veteran)).toBe(true);
    // Deep into the lifetime curve the old 0.1 floor paid these two the same,
    // which is exactly the "camping one action" case the divisor exists for.
    expect(veteran.gt(ancient)).toBe(true);
    expect(ancient.gt(D(0))).toBe(true);
  });

  it("a repeatable event that feeds its own trigger cannot recurse without bound", () => {
    const g = veteranTestGame();
    // Synthesize the dangerous authoring shape: repeatable, triggered by the
    // very aptitude level its own effect pushes upward.
    g.content.storyEvents.push({
      id: "evt_test_runaway",
      repeatable: true,
      trigger: { type: "aptitudeAtLeast", school: "evocation", level: 1 },
      effects: [{ type: "grantAptitudeXp", school: "evocation", amount: 100000, sourceType: "appliedUse" }],
    });

    expect(() => g.grantAptitudeXp("evocation", 100000, "appliedUse")).not.toThrow();
    expect(g.state.persistent.aptitude["evocation"].level).toBeGreaterThan(0);
  });

  it("an out-of-range dialogue line cannot leave the sim paused behind an invisible modal", () => {
    const g = newTestGame();
    g.selectGender("boy");
    expect(g.activeDialogue).not.toBeNull();

    // The state a clipped save could restore: index past the end of the script.
    g.activeDialogue!.lineIndex = 99;
    g.advanceDialogue();

    expect(g.activeDialogue).toBeNull();
    skipDialogue(g);
    expect(g.simPaused()).toBe(false);
  });
});

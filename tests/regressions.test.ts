import { describe, expect, it } from "vitest";
import { Game } from "../src/engine/Game";
import { loadContent } from "../src/content";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import { masterySpeedFromReps } from "../src/engine/modifiers";

function keepTimeMoving(g: ReturnType<typeof newTestGame>): void {
  g.state.loop.activeTask = {
    kind: "study",
    id: "__test_active_time__",
    label: "Test activity",
    totalLoopSec: -1,
    remainingLoopSec: -1,
    animationCategory: "study_solo",
  };
}

/** Regression cover for the correctness audit. Each case reproduces the
 * original failure, not just the shape of the fix. */
describe("audit regressions", () => {
  it("a malformed import is rejected without wedging the live engine", () => {
    const g = veteranTestGame();
    const good = g.state;
    const junk = btoa(unescape(encodeURIComponent(JSON.stringify({ version: 1 }))));

    expect(g.importSave(junk)).toBe(false);
    expect(g.state).toBe(good);

    // Idle is intentionally frozen now, so prove both that idle remains safe
    // and that the engine still advances once the player chooses an activity.
    expect(() => g.advanceLoop(100)).not.toThrow();
    expect(g.state.loop.doomClock.elapsedSec).toBe(0);
    keepTimeMoving(g);
    g.advanceLoop(100);
    expect(g.state.loop.doomClock.elapsedSec).toBeGreaterThan(0);
  });

  it("a save with a garbled lastSeenAt cannot NaN-poison the doom clock", () => {
    const g = veteranTestGame();
    const raw = JSON.parse(serializeGameState(g.state));
    delete raw.meta.lastSeenAt;

    const restored = deserializeGameState(JSON.stringify(raw));
    expect(Number.isFinite(restored.meta.lastSeenAt)).toBe(true);

    // This regression deliberately exercises the generic engine repair path,
    // not Loopbound's action-driven time wrapper.
    const g2 = new Game(loadContent());
    g2.state = restored;
    g2.applyOfflineProgress();
    expect(Number.isFinite(g2.state.loop.doomClock.elapsedSec)).toBe(true);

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
    g.state.flags.school_evocation_known = true;
    delete (g.state.persistent.aptitude as Record<string, unknown>)["evocation"];
    delete (g.state.loop.xpGainedThisLoop as Record<string, unknown>)["evocation"];

    expect(() => g.grantAptitudeXp("evocation", 10, "appliedUse")).not.toThrow();
    expect(g.state.persistent.aptitude["evocation"].xp.gt(0)).toBe(true);

    keepTimeMoving(g);
    g.advanceLoop(100);
    expect(g.state.loop.inLoopClockSec).toBeGreaterThan(0);
  });

  it("the in-loop clock never overshoots the doom deadline", () => {
    const g = veteranTestGame();
    const total = g.state.loop.doomClock.totalDurationSec;
    keepTimeMoving(g);
    g.advanceLoop(total + 5000);
    expect(g.state.loop.inLoopClockSec).toBeLessThanOrEqual(total);
    expect(g.state.loop.doomClock.elapsedSec).toBe(total);
  });

  it("a generator boost cannot be re-stamped into permanent uptime", () => {
    const g = veteranTestGame();
    const genId = "gen_mana_well";
    g.state.loop.generators[genId] = { owned: 1, boostUntilLoopSec: 0 };
    keepTimeMoving(g);

    g.boostGenerator(genId);
    const until = g.state.loop.generators[genId].boostUntilLoopSec;
    expect(until).toBeGreaterThan(0);

    g.advanceLoop(10);
    g.boostGenerator(genId);
    expect(g.state.loop.generators[genId].boostUntilLoopSec).toBe(until);

    g.advanceLoop(until + 10);
    g.boostGenerator(genId);
    expect(g.state.loop.generators[genId].boostUntilLoopSec).toBeGreaterThan(until);
  });

  it("automatic mastery continues to diminish instead of becoming linear at high practice", () => {
    const earlyGain = masterySpeedFromReps(4) - masterySpeedFromReps(0);
    const veteranGain = masterySpeedFromReps(24) - masterySpeedFromReps(20);
    const ancientGain = masterySpeedFromReps(44) - masterySpeedFromReps(40);

    expect(earlyGain).toBeGreaterThan(veteranGain);
    expect(veteranGain).toBeGreaterThan(ancientGain);
    expect(ancientGain).toBeGreaterThan(0);
    expect(masterySpeedFromReps(10_000)).toBeLessThanOrEqual(6);
  });

  it("a repeatable event that feeds its own trigger cannot recurse without bound", () => {
    const g = veteranTestGame();
    g.state.flags.school_evocation_known = true;
    for (const tier of g.content.schools.evocation.tiers.slice(1)) {
      g.state.flags[tier.knowledgeFlag!] = true;
    }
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

    g.activeDialogue!.lineIndex = 99;
    g.advanceDialogue();

    expect(g.activeDialogue).toBeNull();
    skipDialogue(g);
    expect(g.simPaused()).toBe(false);
  });
});

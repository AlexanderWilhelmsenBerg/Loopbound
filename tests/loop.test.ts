import { describe, expect, it } from "vitest";
import { D } from "../src/engine/num";
import { createLoopState, settleLoop } from "../src/engine/LoopManager";
import { masterySpeedFromReps } from "../src/engine/modifiers";
import { newTestGame } from "./helpers";

describe("LoopManager reset model (spec §5/§6)", () => {
  it("rebuilds LoopState entirely while retaining practiced experience", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    g.state.flags["wore_amulet_once"] = true;
    const loop = g.state.loop;

    loop.resources.mana = D(999);
    loop.generators["gen_mana_well"] = { owned: 3, boostUntilLoopSec: 0 };
    loop.repsThisLoop["rep_swordplay"] = 12;
    loop.worldState["sentry_down"] = true;
    loop.unlockedActions.push("act_wear_amulet");
    loop.inLoopClockSec = 5000;
    loop.doomClock.elapsedSec = 5000;

    settleLoop(g.state, g.content, "death");
    g.state.loop = createLoopState(g.state, g.content, 2);

    const fresh = g.state.loop;
    expect(fresh.loopNumber).toBe(2);
    expect(fresh.resources.mana.toNumber()).toBe(0);
    expect(fresh.generators).toEqual({});
    expect(fresh.repsThisLoop).toEqual({});
    expect(fresh.worldState).toEqual({});
    expect(fresh.unlockedActions).toEqual([]);
    expect(fresh.doomClock.elapsedSec).toBe(0);
    expect(fresh.doomClock.totalDurationSec).toBe(g.content.balance.doomClockTotalSec);

    // Practice itself carried over. No spendable point conversion is involved.
    expect(g.state.persistent.muscleMemory.points.eq(0)).toBe(true);
    expect(g.state.persistent.muscleMemory.lifetimeReps["rep_swordplay"]).toBe(12);
    expect(g.state.persistent.loopHistory).toHaveLength(1);
    expect(g.state.persistent.loopHistory[0].cause).toBe("death");
  });

  it("automatic mastery grows quickly at first and then has diminishing returns", () => {
    const novice = masterySpeedFromReps(0);
    const one = masterySpeedFromReps(1);
    const five = masterySpeedFromReps(5);
    const ten = masterySpeedFromReps(10);
    const fifty = masterySpeedFromReps(50);

    expect(novice).toBe(1);
    expect(one).toBeGreaterThan(novice);
    expect(five).toBeGreaterThan(one);
    expect(ten).toBeGreaterThan(five);
    expect(fifty).toBeGreaterThan(ten);
    expect(fifty).toBeLessThanOrEqual(6);

    // Five later repetitions add less speed than the first five.
    expect(ten - five).toBeLessThan(five - novice);
  });

  it("ends the loop when the doom clock expires — fixed deadline, §6.3", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    g.state.flags["wore_amulet_once"] = true;
    g.state.flags["bandit_wall_cleared"] = true;
    g.advanceLoop(g.content.balance.doomClockTotalSec + 1);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.summary?.cause).toBe("doom_clock_expired");
  });

  it("aptitude XP persists across resets and levels up with study after the school is learned", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    g.state.flags["wore_amulet_once"] = true;
    g.state.flags["bandit_wall_cleared"] = true;
    g.state.flags["school_evocation_known"] = true;

    expect(g.startStudy("evocation")).toBe(true);
    g.advanceLoop(3000);
    const xpAfter = g.state.persistent.aptitude.evocation.xp;
    const levelAfter = g.state.persistent.aptitude.evocation.level;
    expect(levelAfter >= 1 || xpAfter.gt(0)).toBe(true);

    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    expect(g.state.persistent.aptitude.evocation.level).toBe(levelAfter);
    expect(g.state.loop.loopNumber).toBe(2);
  });

  it("offline progress advances generators, capped, never past doom clock", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    g.state.flags["wore_amulet_once"] = true;
    g.state.loop.generators["gen_mana_well"] = { owned: 2, boostUntilLoopSec: 0 };

    g.state.meta.lastSeenAt = Date.now() - 1000 * 60 * 60;
    g.applyOfflineProgress();

    expect(g.state.loop.resources.mana.gt(0)).toBe(true);
    expect(g.offlineReport).not.toBeNull();
    expect(g.state.loop.doomClock.elapsedSec).toBeLessThanOrEqual(
      g.state.loop.doomClock.totalDurationSec
    );
  });
});

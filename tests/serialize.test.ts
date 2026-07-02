import { describe, expect, it } from "vitest";
import { serializeGameState, deserializeGameState } from "../src/engine/serialize";
import { Decimal } from "../src/engine/num";
import { newTestGame } from "./helpers";

describe("save round-trip (spec §12.1)", () => {
  it("serializes and restores a full GameState with Decimals intact", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "girl";
    g.state.loop.resources.mana = new Decimal("1.5e12");
    g.state.persistent.muscleMemory.points = new Decimal(37.5);
    g.state.persistent.aptitude.glyphs.xp = new Decimal(250);
    g.state.flags["puzzle_tower_lock_solved"] = true;

    const json = serializeGameState(g.state);
    const restored = deserializeGameState(json);

    expect(restored.loop.resources.mana).toBeInstanceOf(Decimal);
    expect(restored.loop.resources.mana.toString()).toBe("1500000000000");
    expect(restored.persistent.muscleMemory.points.toNumber()).toBe(37.5);
    expect(restored.persistent.aptitude.glyphs.xp.toNumber()).toBe(250);
    expect(restored.flags["puzzle_tower_lock_solved"]).toBe(true);
    expect(restored.meta.protagonistGender).toBe("girl");

    // Restored state must be fully operational, not just structurally equal.
    const g2 = newTestGame();
    g2.state = restored;
    g2.state.flags["wore_amulet_once"] = true;
    g2.state.flags["bandit_wall_cleared"] = true;
    g2.advanceLoop(100);
    expect(g2.state.loop.doomClock.elapsedSec).toBeGreaterThan(0);
  });
});

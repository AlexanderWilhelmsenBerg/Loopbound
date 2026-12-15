import { describe, expect, it } from "vitest";
import { serializeGameState, deserializeGameState } from "../src/engine/serialize";
import { Decimal } from "../src/engine/num";
import { newTestGame, veteranTestGame } from "./helpers";

describe("save round-trip (spec §12.1)", () => {
  it.each(["act_lecture_glyphs", "act_lecture_life", "act_visit_tinker"])(
    "drops retired active action %s on import and boot without spending loop time",
    async (id) => {
      const old = veteranTestGame();
      old.state.loop.currentRegionId = "village_bellhollow";
      old.state.loop.inLoopClockSec = old.state.loop.doomClock.elapsedSec = 300;
      old.state.meta.lastSeenAt = Date.now() - 60_000;
      old.state.loop.activeTask = {
        kind: "action", id, label: "An old lesson",
        totalLoopSec: 600, remainingLoopSec: 300, animationCategory: "study_lecture",
      };
      old.state.flags.school_glyphs_known = true;
      old.state.persistent.aptitude.glyphs.xp = new Decimal(20);

      const imported = newTestGame();
      expect(imported.importSave(old.exportSave())).toBe(true);
      const booted = newTestGame();
      await booted.init({
        name: "older save",
        load: async () => serializeGameState(old.state),
        save: async () => undefined,
        clear: async () => undefined,
      });
      for (const g of [imported, booted]) {
        expect(g.state.loop.activeTask).toBeNull();
        expect(g.state.flags.school_glyphs_known).toBe(true);
        expect(g.state.persistent.aptitude.glyphs.xp.toNumber()).toBe(20);
        g.advanceLoop(600);
        expect(g.state.loop.inLoopClockSec).toBe(300);
        expect(g.performAction("act_listen_gossip")).toBe(true);
      }
    },
  );

  it("clears after a delayed write and suppresses old-character autosaves during the wipe", async () => {
    const g = newTestGame();
    let payload: string | null = null;
    let finishWrite!: () => void;
    const write = new Promise<void>(resolve => { finishWrite = resolve; });
    await g.init({
      name: "delayed storage",
      load: async () => payload,
      save: async (_key, data) => { await write; payload = data; },
      clear: async () => { payload = null; },
    });
    g.selectGender("girl");
    const wiped = g.wipeSave();
    const lateAutosave = g.save();
    finishWrite();
    expect(await wiped).toBe(true);
    await lateAutosave;
    expect(payload).toBeNull();
    expect(g.state.meta.protagonistGender).toBeNull();
  });

  it("keeps task groups through resets and restores older saves without groups", () => {
    const g = veteranTestGame();
    expect(g.state.settings.taskGroups).toEqual([]);
    const group = { name: "Forest errands", regionId: "forest_path", actionIds: ["act_follow_orm_cart", "act_scout_patrols"] };
    g.state.settings.taskGroups = [group];
    g.voluntaryReset();
    g.beginNextLoop();
    expect(deserializeGameState(serializeGameState(g.state)).settings.taskGroups).toEqual([group]);
    const old = JSON.parse(serializeGameState(g.state));
    delete old.settings.taskGroups;
    expect(deserializeGameState(JSON.stringify(old)).settings.taskGroups).toEqual([]);
  });

  it("serializes and restores a full GameState with Decimals intact", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "girl";
    g.state.loop.resources.mana = new Decimal("1.5e12");
    // Legacy Memory currency remains serializable for old-save compatibility,
    // even though current gameplay no longer spends it.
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

    // Restored state must be fully operational. Idle is intentionally frozen;
    // an explicit activity must advance lived time.
    const g2 = newTestGame();
    g2.state = restored;
    g2.state.flags["wore_amulet_once"] = true;
    g2.state.flags["bandit_wall_cleared"] = true;
    g2.advanceLoop(100);
    expect(g2.state.loop.doomClock.elapsedSec).toBe(0);

    g2.state.loop.activeTask = {
      kind: "study",
      id: "__test_active_time__",
      label: "Test activity",
      totalLoopSec: -1,
      remainingLoopSec: -1,
      animationCategory: "study_solo",
    };
    g2.advanceLoop(100);
    expect(g2.state.loop.doomClock.elapsedSec).toBeGreaterThan(0);
  });
});

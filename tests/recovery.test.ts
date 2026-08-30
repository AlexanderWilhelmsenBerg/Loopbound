import { describe, expect, it } from "vitest";
import { Game } from "../src/engine/Game";
import { loadContent } from "../src/content";
import { serializeGameState } from "../src/engine/serialize";
import type { SaveAdapter } from "../src/platform/saveAdapter";
import { newTestGame, skipDialogue } from "./helpers";

class MemoryAdapter implements SaveAdapter {
  name = "memory";
  store = new Map<string, string>();
  async load(key: string) {
    return this.store.get(key) ?? null;
  }
  async save(key: string, data: string) {
    this.store.set(key, data);
  }
  async clear(key: string) {
    this.store.delete(key);
  }
}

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

describe("save-state edge recovery (code-review findings)", () => {
  it("does not charge away-time against the fresh loop when the save was on the summary screen", async () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    g.state.flags["wore_amulet_once"] = true;
    g.endLoop("death");
    expect(g.state.loop.ended).not.toBeNull();
    g.state.meta.lastSeenAt = Date.now() - 3 * 60 * 60 * 1000;

    const adapter = new MemoryAdapter();
    adapter.store.set("loopbound-save-v1", serializeGameState(g.state));

    // Generic engine recovery is still tested here; LoopboundGame adds the
    // stricter action-driven idle policy on top of this serialization path.
    const g2 = new Game(loadContent());
    await g2.init(adapter);
    skipDialogue(g2);

    expect(g2.state.loop.loopNumber).toBe(g.state.loop.loopNumber + 1);
    expect(g2.state.loop.ended).toBeNull();
    expect(g2.state.loop.doomClock.elapsedSec).toBe(0);

    expect(g2.summary).not.toBeNull();
    expect(g2.summary!.nextLoopNumber).toBe(g2.state.loop.loopNumber);
    g2.beginNextLoop();
    expect(g2.summary).toBeNull();
    expect(g2.state.pendingSummary).toBeNull();
  });

  it("importing a save exported from the summary screen does not softlock", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "girl";
    g.state.flags["wore_amulet_once"] = true;
    g.endLoop("voluntary_reset");
    const blob = g.exportSave();

    const g2 = newTestGame();
    g2.state.meta.protagonistGender = "girl";
    expect(g2.importSave(blob)).toBe(true);
    skipDialogue(g2);

    expect(g2.state.loop.ended).toBeNull();
    expect(g2.summary).not.toBeNull();
    g2.beginNextLoop();
    skipDialogue(g2);
    expect(g2.summary).toBeNull();
    expect(g2.simPaused()).toBe(false);

    // Playable does not mean idle time advances anymore. Prove idle is frozen,
    // then prove an explicit activity advances normally.
    g2.advanceLoop(100);
    expect(g2.state.loop.doomClock.elapsedSec).toBe(0);
    keepTimeMoving(g2);
    g2.advanceLoop(100);
    expect(g2.state.loop.doomClock.elapsedSec).toBeGreaterThan(0);
  });

  it("an open dialogue survives save/restore, keeping its choice-gated effects", () => {
    const g = newTestGame();
    g.selectGender("boy");
    skipDialogue(g);

    // The raid is a timed story beat, but time only passes through actual
    // activity now. Walk with the friend until harvest evening runs out.
    let guard = 0;
    while (!g.activeDialogue && guard++ < 30) {
      expect(g.performAction("act_walk_with_wren")).toBe(true);
      const duration = g.state.loop.activeTask!.remainingLoopSec;
      g.advanceLoop(duration + 1);
    }
    expect(g.activeDialogue?.def.id).toBe("dlg_opening");
    skipDialogue(g);

    g.performAction("act_follow_bandits");
    g.advanceLoop(2000);
    skipDialogue(g);

    g.travelTo("orchard_gate");
    g.advanceLoop(400);
    skipDialogue(g);
    g.travelTo("briar_lane");
    g.advanceLoop(500);
    skipDialogue(g);
    g.travelTo("creek_ford");
    g.advanceLoop(600);
    skipDialogue(g);
    g.performAction("act_read_creek_trail");
    g.advanceLoop(500);
    skipDialogue(g);
    g.travelTo("fallen_oak");
    g.advanceLoop(500);
    skipDialogue(g);
    g.travelTo("amulet_hollow");
    g.advanceLoop(500);
    skipDialogue(g);

    g.performAction("act_search_hollow");
    g.advanceLoop(700);
    expect(g.activeDialogue?.def.id).toBe("dlg_find_amulet");
    expect(g.state.loop.firedEvents).toContain("evt_find_amulet");

    const blob = g.exportSave();

    const g2 = newTestGame();
    g2.state.meta.protagonistGender = "boy";
    expect(g2.importSave(blob)).toBe(true);
    expect(g2.activeDialogue?.def.id).toBe("dlg_find_amulet");
    skipDialogue(g2);
    expect(g2.state.loop.unlockedActions).toContain("act_wear_amulet");
  });

  it("offline time does not pass while a sim-pausing dialogue was open", () => {
    const g = newTestGame();
    g.selectGender("boy");
    expect(g.activeDialogue?.def.pausesSim).toBe(true);
    g.state.meta.lastSeenAt = Date.now() - 60 * 60 * 1000;

    const doomBefore = g.state.loop.doomClock.elapsedSec;
    g.applyOfflineProgress();
    expect(g.state.loop.doomClock.elapsedSec).toBe(doomBefore);
    expect(g.offlineReport).toBeNull();
  });

  it("a backwards clock step never rewinds active simulation", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    g.state.flags["wore_amulet_once"] = true;
    g.state.flags["bandit_wall_cleared"] = true;
    keepTimeMoving(g);
    g.advanceLoop(600);
    const doom = g.state.loop.doomClock.elapsedSec;

    g.advanceLoop(0);
    expect(g.state.loop.doomClock.elapsedSec).toBeGreaterThanOrEqual(doom);
  });
});

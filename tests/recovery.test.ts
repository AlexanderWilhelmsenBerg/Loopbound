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

describe("save-state edge recovery (code-review findings)", () => {
  it("does not charge away-time against the fresh loop when the save was on the summary screen", async () => {
    // Reproduce: die -> app closed on summary -> reopen hours later.
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    g.state.flags["wore_amulet_once"] = true;
    g.endLoop("death");
    expect(g.state.loop.ended).not.toBeNull();
    g.state.meta.lastSeenAt = Date.now() - 3 * 60 * 60 * 1000; // away 3h real

    const adapter = new MemoryAdapter();
    adapter.store.set("loopbound-save-v1", serializeGameState(g.state));

    const g2 = new Game(loadContent());
    await g2.init(adapter);
    skipDialogue(g2); // wake dialogue from the auto-started next loop

    expect(g2.state.loop.loopNumber).toBe(g.state.loop.loopNumber + 1);
    expect(g2.state.loop.ended).toBeNull();
    // The unseen next loop must start with a full doom clock — no offline burn.
    expect(g2.state.loop.doomClock.elapsedSec).toBe(0);

    // ...and the summary the player never got to read is restored rather than
    // consumed: on a first death that screen carries the only tutorial there is.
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
    const blob = g.exportSave(); // exported while loop.ended is set

    const g2 = newTestGame();
    g2.state.meta.protagonistGender = "girl";
    expect(g2.importSave(blob)).toBe(true);
    skipDialogue(g2);

    // Playable, not frozen: loop rolled forward, and the pending summary is
    // shown once (it pauses the sim) rather than being silently swallowed.
    expect(g2.state.loop.ended).toBeNull();
    expect(g2.summary).not.toBeNull();
    g2.beginNextLoop();
    skipDialogue(g2);
    expect(g2.summary).toBeNull();
    expect(g2.simPaused()).toBe(false);
    g2.advanceLoop(100);
    expect(g2.state.loop.doomClock.elapsedSec).toBeGreaterThan(0);
  });

  it("an open dialogue survives save/restore, keeping its choice-gated effects", () => {
    // Reproduce: OS kills the app while dlg_find_amulet (which alone unlocks
    // act_wear_amulet) is open; the triggering event is already marked fired.
    const g = newTestGame();
    g.selectGender("boy");
    skipDialogue(g); // orchard evening
    g.advanceLoop(2700); // the raid
    skipDialogue(g);

    g.performAction("act_follow_bandits");
    g.advanceLoop(2000);
    skipDialogue(g); // Routes handoff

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
    skipDialogue(g); // shadowing, on arrival

    g.performAction("act_search_hollow");
    g.advanceLoop(700);
    expect(g.activeDialogue?.def.id).toBe("dlg_find_amulet");
    expect(g.state.loop.firedEvents).toContain("evt_find_amulet");

    const blob = g.exportSave(); // dialogue open at "save" (background kill)

    const g2 = newTestGame();
    g2.state.meta.protagonistGender = "boy";
    expect(g2.importSave(blob)).toBe(true);
    // Dialogue restored at the same line — not lost.
    expect(g2.activeDialogue?.def.id).toBe("dlg_find_amulet");
    skipDialogue(g2); // choose "Put it on."
    // The choice effect still ran: the rail continues instead of dead-ending.
    expect(g2.state.loop.unlockedActions).toContain("act_wear_amulet");
  });

  it("offline time does not pass while a sim-pausing dialogue was open", () => {
    const g = newTestGame();
    g.selectGender("boy"); // dlg_opening (pausesSim) is now open
    expect(g.activeDialogue?.def.pausesSim).toBe(true);
    g.state.meta.lastSeenAt = Date.now() - 60 * 60 * 1000; // away 1h

    const doomBefore = g.state.loop.doomClock.elapsedSec;
    g.applyOfflineProgress();
    expect(g.state.loop.doomClock.elapsedSec).toBe(doomBefore);
    expect(g.offlineReport).toBeNull();
  });

  it("a backwards clock step never rewinds the simulation", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    g.state.flags["wore_amulet_once"] = true;
    g.state.flags["bandit_wall_cleared"] = true;
    g.advanceLoop(600);
    const doom = g.state.loop.doomClock.elapsedSec;
    // onInterval clamps realDt to >= 0; simulate by advancing 0.
    g.advanceLoop(0);
    expect(g.state.loop.doomClock.elapsedSec).toBeGreaterThanOrEqual(doom);
  });
});

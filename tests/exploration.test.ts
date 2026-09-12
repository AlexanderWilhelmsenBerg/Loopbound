import { describe, expect, it } from "vitest";
import { veteranTestGame } from "./helpers";
import { createLoopState } from "../src/engine/LoopManager";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import { explorationKey } from "../src/engine/modifiers";

describe("the permanent progress ledger", () => {
  it("keeps exploration progress across loops while the sweep counter resets", () => {
    const g = veteranTestGame();
    g.state.persistent.progress[explorationKey("amulet_hollow")] = 40;
    g.state.loop.sweepsThisLoop["amulet_hollow"] = 3;

    g.state.loop = createLoopState(g.state, g.content, 3);

    expect(g.state.persistent.progress[explorationKey("amulet_hollow")]).toBe(40);
    expect(g.state.loop.sweepsThisLoop).toEqual({});
  });

  // repair() spreads emptyPersistent(), so the generic ledger needs no
  // SAVE_VERSION bump — but a save written before the field existed has to
  // prove that, not be assumed to.
  it("repairs a save written before the ledger existed, mid-loop and all", () => {
    const g = veteranTestGame();
    g.state.persistent.progress[explorationKey("amulet_hollow")] = 20;
    g.state.loop.sweepsThisLoop["amulet_hollow"] = 1;

    const parsed = JSON.parse(serializeGameState(g.state)) as Record<string, unknown>;
    delete (parsed.persistent as Record<string, unknown>).progress;
    delete (parsed.loop as Record<string, unknown>).sweepsThisLoop;

    const restored = deserializeGameState(JSON.stringify(parsed));

    expect(restored.persistent.progress).toEqual({});
    expect(restored.loop.sweepsThisLoop).toEqual({});
  });
});

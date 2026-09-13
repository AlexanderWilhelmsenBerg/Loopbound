import { describe, expect, it } from "vitest";
import { Game } from "../src/engine/Game";
import { loadContent } from "../src/content";
import { serializeGameState } from "../src/engine/serialize";
import type { SaveAdapter } from "../src/platform/saveAdapter";
import type { LogEntry } from "../src/model/types";
import type { LoopboundGame } from "../src/engine/LoopboundGame";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";

/** The routes into a conversation all run through content, and no shipped event
 *  shows one dialogue twice in a loop — so reaching enqueueDialogue directly is
 *  the only way to drive these cases without inventing test-only content. */
function showDialogue(g: LoopboundGame, dialogueId: string): void {
  (g as unknown as { enqueueDialogue(id: string): void }).enqueueDialogue(dialogueId);
}

function entries(g: LoopboundGame, kind: LogEntry["kind"]): LogEntry[] {
  return g.state.loop.log.filter((entry) => entry.kind === kind);
}

/** Advance past the current line, taking `choiceIndex` where one is offered. */
function readTo(g: LoopboundGame, lines: number, choiceIndex = 0): void {
  for (let i = 0; i < lines && g.activeDialogue; i += 1) g.advanceDialogue(choiceIndex);
}

describe("the story reaches the log", () => {
  it("records every displayed line with its speaker resolved", () => {
    const g = veteranTestGame();
    const def = g.content.dialogues["dlg_find_amulet"];
    expect(def).toBeDefined();

    showDialogue(g, "dlg_find_amulet");
    readTo(g, def.lines.length);
    expect(g.activeDialogue).toBeNull();

    const dialogue = entries(g, "dialogue");
    expect(dialogue).toHaveLength(def.lines.length);
    expect(dialogue.map((entry) => entry.text)).toEqual(def.lines.map((line) => g.template(line.text)));
    // Narration carries no speaker: three quarters of the story is narration,
    // and attributing it would print "narration:" in front of the prose.
    expect(dialogue.map((entry) => entry.speaker)).toEqual([undefined, "You", undefined]);
  });

  it("logs the line the player actually read, not the authored default", () => {
    const g = veteranTestGame();
    g.state.loop.loopNumber = 12; // past the loopVariant gate on line 0
    const variant = g.content.dialogues["dlg_find_amulet"].loopVariants?.[0];
    expect(variant?.overrideLineIndex).toBe(0);

    showDialogue(g, "dlg_find_amulet");
    expect(entries(g, "dialogue")[0]?.text).toBe(g.template(variant!.text));
  });

  it("does not print a scene twice when the same dialogue is entered again", () => {
    const g = veteranTestGame();
    const lineCount = g.content.dialogues["dlg_find_amulet"].lines.length;

    showDialogue(g, "dlg_find_amulet");
    readTo(g, lineCount);
    showDialogue(g, "dlg_find_amulet");
    readTo(g, lineCount);

    expect(entries(g, "dialogue")).toHaveLength(lineCount);
  });

  it("logs the same scene again in a later loop", () => {
    const g = veteranTestGame();
    const lineCount = g.content.dialogues["dlg_find_amulet"].lines.length;

    showDialogue(g, "dlg_find_amulet");
    readTo(g, lineCount);
    g.endLoop("voluntary_reset");
    g.beginNextLoop();

    showDialogue(g, "dlg_find_amulet");
    expect(entries(g, "dialogue")).toHaveLength(1);
  });

  it("records the choice the player took, once, carrying its label", () => {
    const g = veteranTestGame();
    const choices = g.content.dialogues["dlg_find_amulet"].lines[1].choices!;
    expect(choices).toHaveLength(2);

    showDialogue(g, "dlg_find_amulet");
    g.advanceDialogue(); // past line 0
    g.advanceDialogue(1); // take the second branch

    const taken = entries(g, "choice");
    expect(taken).toHaveLength(1);
    expect(taken[0].text).toBe(g.template(choices[1].text));
    expect(taken[0].speaker).toBe("You");
    // Decision before consequence: this branch's own log effect follows it.
    const chosenAt = g.state.loop.log.indexOf(taken[0]);
    expect(g.state.loop.log.slice(chosenAt + 1).some((e) => e.text.startsWith("You pocket it."))).toBe(true);
  });

  it("keeps the lines already shown when the loop ends mid-dialogue", () => {
    const g = veteranTestGame();
    const def = g.content.dialogues["dlg_ending_argue"];
    expect(def.lines.length).toBeGreaterThan(3);

    showDialogue(g, "dlg_ending_argue");
    readTo(g, 2); // three lines displayed, four still unread
    expect(g.activeDialogue?.lineIndex).toBe(2);

    g.endLoop("death");
    expect(g.activeDialogue).toBeNull();

    const dialogue = entries(g, "dialogue");
    expect(dialogue).toHaveLength(3);
    expect(dialogue.map((entry) => entry.text)).toEqual(
      def.lines.slice(0, 3).map((line) => g.template(line.text))
    );
  });
});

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

function arrivals(g: Game, regionId: string): LogEntry[] {
  const region = g.content.regions[regionId];
  return g.state.loop.log.filter((entry) => entry.kind === "lore" && entry.title === region.displayName);
}

describe("the world describes itself in the transcript", () => {
  it("opens the loop with the region's own prose, before anything happens in it", () => {
    const g = newTestGame();
    g.selectGender("boy");

    const region = g.content.regions[g.state.loop.currentRegionId];
    const first = g.state.loop.log[0];
    expect(first.kind).toBe("lore");
    expect(first.title).toBe(region.displayName);
    expect(first.text).toBe(g.template(region.description));
    skipDialogue(g);
  });

  it("describes the place again on arrival there", () => {
    const g = veteranTestGame();
    expect(arrivals(g, "village_bellhollow")).toHaveLength(0);

    expect(g.travelTo("village_bellhollow")).toBe(true);
    g.advanceLoop(1600);
    expect(g.state.loop.currentRegionId).toBe("village_bellhollow");

    const arrival = arrivals(g, "village_bellhollow");
    expect(arrival).toHaveLength(1);
    expect(arrival[0].text).toBe(g.template(g.content.regions["village_bellhollow"].description));
    skipDialogue(g);
  });

  it("does not repeat the opening line when a mid-loop save is restored", async () => {
    const g = newTestGame();
    g.selectGender("boy");
    skipDialogue(g);
    const regionId = g.state.loop.currentRegionId;
    expect(arrivals(g, regionId)).toHaveLength(1);
    const before = g.state.loop.log.length;

    const adapter = new MemoryAdapter();
    adapter.store.set("loopbound-save-v1", serializeGameState(g.state));
    const restored = new Game(loadContent());
    await restored.init(adapter);

    expect(restored.state.loop.ended).toBeNull();
    expect(restored.state.loop.log).toHaveLength(before);
    expect(arrivals(restored, regionId)).toHaveLength(1);
  });

  it("gives the next loop its own opening line", () => {
    const g = newTestGame();
    g.selectGender("boy");
    skipDialogue(g);
    g.endLoop("voluntary_reset");
    g.beginNextLoop();

    expect(arrivals(g, g.state.loop.currentRegionId)).toHaveLength(1);
    expect(g.state.loop.log[0].kind).toBe("lore");
  });
});

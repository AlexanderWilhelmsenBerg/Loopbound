import { describe, expect, it } from "vitest";
import type { LogEntry } from "../src/model/types";
import type { LoopboundGame } from "../src/engine/LoopboundGame";
import { veteranTestGame } from "./helpers";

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

import { describe, expect, it } from "vitest";
import { magicInstabilityCue } from "../src/engine/magicInstability";
import { getSkillCompetence, isSkillKnown } from "../src/engine/skills";
import { skipDialogue, veteranTestGame } from "./helpers";

function engine() {
  const g = veteranTestGame();
  for (const [id, delta] of [["test_magic_cast", 55], ["test_magic_ground", -40], ["test_magic_teach", 0], ["test_magic_choice", 0]] as const) {
    g.content.actions[id] = {
      id, displayName: id, regionId: "amulet_hollow", category: "Study", exertion: "None", repeatable: true,
      methods: [{
        id: "work", label: "Work", primaryStat: "instruction:fieldwork", baseTimeCostSec: 240, animationCategory: "study_solo",
        mastery: { taskRepGain: 0, groupRepGain: 0 },
        grants: delta === 0 ? [] : [{ type: "magicInstability", delta }, { type: "resource", resourceId: "mana", amount: 1 }],
      }],
    };
  }
  g.content.storyEvents.push({
    id: "test_magic_tutor", trigger: { type: "actionPerformed", actionId: "test_magic_teach" },
    effects: [{ type: "teachMagicSense" }],
  });
  return g;
}

function perform(g: ReturnType<typeof engine>, id = "test_magic_cast") {
  expect(g.performAction(id)).toBe(true);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
  skipDialogue(g);
}

function next(g: ReturnType<typeof engine>) {
  g.beginNextLoop();
  skipDialogue(g);
}

describe("magic instability and learned sense", () => {
  it("charges only finished work; fatal recoil wins over completion rewards", () => {
    const g = engine();
    expect(g.performAction("test_magic_cast")).toBe(true);
    const duration = g.state.loop.activeTask!.remainingLoopSec;
    g.advanceLoop(duration / 2);
    g.cancelTask();
    const before = g.state.loop.resources.mana;
    perform(g);
    expect(g.state.loop.ended).toBeNull();
    expect(magicInstabilityCue(g.state)).toBe("lingering");
    expect(g.state.loop.resources.mana.eq(before.add(1))).toBe(true);
    const firstMana = g.state.loop.resources.mana;
    perform(g);
    expect(g.state.loop.resources.mana.eq(firstMana)).toBe(true);
    expect(g.state.loop.ended).toMatchObject({ cause: "death", headline: expect.stringMatching(/turns in on itself/) });
    expect(g.state.loop.health).toBe(0);
    expect(getSkillCompetence(g.state, "magic_sense")).toBe(2);
  });

  it("retains only magic losses, recognizes the third death, and resets instability", () => {
    const g = engine();
    g.endLoop("death", "ordinary death");
    expect(getSkillCompetence(g.state, "magic_sense")).toBe(0);
    next(g);
    for (let i = 1; i <= 4; i++) {
      perform(g);
      expect(g.state.loop.ended).toBeNull(); // after reset, the first cast is safe
      perform(g);
      expect(g.state.loop.ended?.cause).toBe("death");
      expect(getSkillCompetence(g.state, "magic_sense")).toBe(2 * i);
      expect(isSkillKnown(g.state, "magic_sense")).toBe(i >= 3);
      next(g);
    }
    expect(magicInstabilityCue(g.state)).toBe("steady");
    perform(g);
    expect(magicInstabilityCue(g.state)).toBe("strained");
    perform(g, "test_magic_ground");
    expect(magicInstabilityCue(g.state)).toBe("steady");
    perform(g);
    expect(magicInstabilityCue(g.state)).toBe("strained");
    expect(g.state.loop.ended).toBeNull();
  });

  it("a taught first lesson works without requiring deaths and does not repeatedly award progress", () => {
    const g = engine();
    perform(g, "test_magic_teach");
    expect(isSkillKnown(g.state, "magic_sense")).toBe(true);
    expect(getSkillCompetence(g.state, "magic_sense")).toBe(10);
    perform(g, "test_magic_teach");
    expect(getSkillCompetence(g.state, "magic_sense")).toBe(10);
    expect(magicInstabilityCue(g.state)).toBe("steady");
  });

  it("leaves volatile work live-only on offline recovery and avoids double credit on reload", () => {
    const g = engine();
    perform(g);
    expect(g.performAction("test_magic_cast")).toBe(true);
    const clock = g.state.loop.inLoopClockSec;
    g.state.meta.lastSeenAt = Date.now() - 60_000;
    g.applyOfflineProgress();
    expect(g.state.loop.inLoopClockSec).toBe(clock);
    expect(getSkillCompetence(g.state, "magic_sense")).toBe(0);
    expect(g.importSave(g.exportSave())).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.importSave(g.exportSave())).toBe(true);
    g.advanceLoop(3600);
    expect(getSkillCompetence(g.state, "magic_sense")).toBe(2);
    next(g);
    perform(g);
    expect(g.state.loop.ended).toBeNull();
  });

  it("applies a resolved dialogue backfire once through the same fatal settlement", () => {
    const g = engine();
    g.content.dialogues.test_magic_backfire = {
      id: "test_magic_backfire", pausesSim: true,
      lines: [{ speaker: "narrator", text: "The working gets away from you.", choices: [{
        text: "Let go", effects: [{ type: "magicInstability", delta: 100, deathHeadline: "The practice backfires." }],
      }] }],
    };
    g.content.storyEvents.push({
      id: "test_magic_backfire_on_finish",
      trigger: { type: "actionPerformed", actionId: "test_magic_choice" },
      effects: [{ type: "showDialogue", dialogueId: "test_magic_backfire" }],
    });
    expect(g.performAction("test_magic_choice")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.activeDialogue).not.toBeNull();
    expect(g.state.loop.ended).toBeNull();
    g.advanceDialogue(0);
    expect(g.state.loop.ended?.headline).toBe("The practice backfires.");
    expect(getSkillCompetence(g.state, "magic_sense")).toBe(2);
    g.advanceDialogue(0);
    expect(getSkillCompetence(g.state, "magic_sense")).toBe(2);
  });

  it("a catastrophe at the exact completion time does not award a magic-death lesson", () => {
    const g = engine();
    perform(g);
    expect(g.performAction("test_magic_cast")).toBe(true);
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec =
      g.state.loop.doomClock.totalDurationSec - g.state.loop.activeTask!.remainingLoopSec;
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(getSkillCompetence(g.state, "magic_sense")).toBe(0);
  });
});

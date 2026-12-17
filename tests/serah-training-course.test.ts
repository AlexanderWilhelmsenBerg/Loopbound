import { describe, expect, it, vi } from "vitest";
import { createLoopState } from "../src/engine/LoopManager";
import { effectiveActionTimeSec, focusedTrainingSpeed } from "../src/engine/modifiers";
import { getSkillLearningSnapshot, hasSkillTechnique, setSkillCompetence, setSkillKnown } from "../src/engine/skills";
import { journalQuestEntries } from "../src/ui/journalQuestView";
import { skipDialogue, veteranTestGame } from "./helpers";

const hour = 3600;
const village = "village_bellhollow";
const course = "act_continue_sword_training_with_serah";
const demonstration = "act_show_serah_current_form";
const watch = "act_practice_watch_swordplay";
const key = "work_serah_sword_course";
const skill = "swordsmanship";

function fixture(shortClock = false) {
  const g = veteranTestGame();
  g.state.flags.bandit_wall_cleared = true;
  if (shortClock) {
    g.state.meta.pacingPreset = "shortClock";
    g.state.loop = createLoopState(g.state, g.content, 2);
  }
  setSkillKnown(g.state, skill);
  setSkillCompetence(g.state, skill, 25);
  g.state.loop.currentRegionId = village;
  g.state.flags.serah_swordsmanship_source_known = true;
  finish(g, "act_demonstrate_swordsmanship_to_serah");
  finish(g, "act_learn_measure_and_recovery_from_serah");
  return g;
}

type Game = ReturnType<typeof veteranTestGame>;

function finish(g: Game, id: string) {
  expect(g.performAction(id), id).toBe(true);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
  skipDialogue(g);
}

function nextLoop(g: Game) {
  if (!g.state.loop.ended) g.voluntaryReset();
  g.beginNextLoop();
  skipDialogue(g);
}

const work = (g: Game) => g.state.persistent.progress[key] ?? 0;
const rank = (g: Game) => getSkillLearningSnapshot(g.state, g.content, skill)?.rank;

describe("Serah's focused Swordsmanship course", () => {
  it("graduates with 35 credited hours in 17.5 lived hours over five loops and replaces training with permanent Power Slash", () => {
    const g = fixture();
    expect(g.performAction(watch)).toBe(false);
    expect(g.performAction("act_learn_technique_swordsmanship")).toBe(false);
    g.advanceLoop(8 * hour);
    expect(work(g)).toBe(0);
    for (let shift = 0; shift < 5; shift++) {
      if (shift > 0) {
        nextLoop(g);
        const cue = journalQuestEntries(g).side.find(quest => quest.id === "serah_sword_course");
        expect(cue?.text).toContain("show her the form you remember");
        g.state.loop.currentRegionId = village;
        expect(g.performAction(course)).toBe(false);
        finish(g, demonstration);
        expect(g.performAction(demonstration)).toBe(false);
      }
      const before = g.state.loop.inLoopClockSec;
      expect(g.performAction(course)).toBe(true);
      const duration = shift === 4 ? 1.5 * hour : 4 * hour;
      expect(g.state.loop.activeTask?.totalLoopSec).toBe(duration);
      const cue = journalQuestEntries(g).side.find(quest => quest.id === "serah_sword_course");
      expect(cue?.status).toBe("active");
      expect(cue?.text).toContain("practicing with the watch");
      g.advanceLoop(duration - 1);
      expect(rank(g)).toBe("Beginner");
      expect(hasSkillTechnique(g.state, g.content, skill)).toBe(false);
      g.advanceLoop(1);
      expect(g.state.loop.inLoopClockSec - before).toBe(duration);
      expect(work(g)).toBe(shift === 4 ? 35 * hour : (shift + 1) * 8 * hour);
      expect(g.performAction(course)).toBe(false);
    }
    expect(rank(g)).toBe("Intermediate");
    expect(hasSkillTechnique(g.state, g.content, skill)).toBe(true);
    expect(g.activeDialogue?.def.id).toBe("dlg_learn_technique_swordsmanship");
    expect(g.state.persistent.journal.topics).toContain("topic_technique_swordsmanship");
    expect(g.visibleActions().map(action => action.id)).not.toContain(course);
    skipDialogue(g);
    nextLoop(g);
    g.state.loop.currentRegionId = village;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(hasSkillTechnique(g.state, g.content, skill)).toBe(true);
    expect(g.performAction(demonstration)).toBe(false);
    expect(g.performAction(course)).toBe(false);
  });

  it("retains only the work lived before cancellation, reload, safe offline practice, or a Short Clock ending", () => {
    const g = fixture(true);
    expect(g.performAction(course)).toBe(true);
    g.advanceLoop(hour);
    const task = g.state.loop.activeTask!;
    expect(focusedTrainingSpeed(g.content, task)).toBeCloseTo(3);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(work(g)).toBe(2 * hour);
    g.state.meta.lastSeenAt = Date.now() - 30_000;
    g.applyOfflineProgress();
    expect(work(g)).toBeCloseTo(2 * (hour + 1800), 0);
    g.cancelTask();
    const retained = work(g);
    expect(g.performAction(course)).toBe(false);
    g.advanceLoop(hour);
    expect(work(g)).toBe(retained);
    nextLoop(g);
    g.state.loop.currentRegionId = village;
    finish(g, demonstration);
    g.advanceLoop(0);
    expect(work(g)).toBe(retained);
    g.state.loop.inLoopClockSec = 9 * hour;
    g.state.loop.doomClock.elapsedSec = 9 * hour;
    expect(g.performAction(course)).toBe(true);
    g.advanceLoop(8 * hour);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(work(g)).toBeCloseTo(retained + 6 * hour);
    expect(rank(g)).toBe("Beginner");
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(work(g)).toBeCloseTo(retained + 6 * hour);
  });

  it("keeps a saved shift's earned work and gives later shifts the new coaching rate", () => {
    const g = fixture();
    expect(g.performAction(course)).toBe(true);
    const task = g.state.loop.activeTask!;
    task.totalLoopSec = 8 * hour;
    task.remainingLoopSec = 7 * hour;
    g.state.persistent.progress[key] = hour;
    expect(g.importSave(g.exportSave())).toBe(true);
    g.advanceLoop(hour);
    expect(work(g)).toBe(2 * hour);
    g.cancelTask();
    nextLoop(g);
    g.state.loop.currentRegionId = village;
    finish(g, demonstration);
    expect(g.performAction(course)).toBe(true);
    g.advanceLoop(hour);
    expect(work(g)).toBe(4 * hour);
  });

  it("holds graduation at a final-second catastrophe tie until the finishing drill settles", () => {
    const g = fixture(true);
    g.state.persistent.progress[key] = 35 * hour - 1;
    g.state.loop.inLoopClockSec = 12 * hour - 1;
    g.state.loop.doomClock.elapsedSec = 12 * hour - 1;
    expect(g.performAction(course)).toBe(true);
    g.advanceLoop(1);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(rank(g)).toBe("Beginner");
    expect(hasSkillTechnique(g.state, g.content, skill)).toBe(false);
    nextLoop(g);
    g.state.loop.currentRegionId = village;
    finish(g, demonstration);
    finish(g, course);
    expect(work(g)).toBe(35 * hour);
    expect(hasSkillTechnique(g.state, g.content, skill)).toBe(true);
  });

  it("accelerates a long shift on the foreground clock and keeps a two-hour drill at normal speed", () => {
    vi.useFakeTimers();
    const g = fixture();
    try {
      expect(g.performAction(course)).toBe(true);
      expect(focusedTrainingSpeed(g.content, g.state.loop.activeTask)).toBe(1);
      g.advanceLoop(hour);
      const before = g.state.loop.inLoopClockSec;
      g.start();
      vi.advanceTimersByTime(1000);
      expect(g.state.loop.inLoopClockSec - before).toBeGreaterThan(3 * 60);
      expect(work(g)).toBeCloseTo(2 * (g.state.loop.inLoopClockSec - (before - hour)));
      g.cancelTask();
      expect(focusedTrainingSpeed(g.content, g.state.loop.activeTask)).toBe(1);
      nextLoop(g);
      g.state.loop.currentRegionId = village;
      finish(g, demonstration);
      g.state.persistent.progress[key] = 31 * hour;
      const action = g.content.actions[course];
      expect(effectiveActionTimeSec(g.state, g.content, action, action.methods[0])).toBe(2 * hour);
      expect(g.performAction(course)).toBe(true);
      g.advanceLoop(hour);
      expect(focusedTrainingSpeed(g.content, g.state.loop.activeTask)).toBe(1);
    } finally {
      g.stop();
      vi.useRealTimers();
    }
  });
});

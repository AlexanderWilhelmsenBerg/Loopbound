import { describe, expect, it } from "vitest";
import { magicInstabilityCue, magicPracticeTimeLeft, PRACTICE_EXERCISE_SEC } from "../src/engine/magicInstability";
import { getSkillCompetence, isSkillKnown } from "../src/engine/skills";
import { skipDialogue, veteranTestGame } from "./helpers";

function novice() {
  const g = veteranTestGame();
  g.state.flags.school_glyphs_known = true;
  g.state.flags.bandit_wall_cleared = true;
  return g;
}

describe("Act I practical magic exercises", () => {
  it("settles a lived exercise once, after completing it across stop and save", () => {
    const g = novice();
    expect(g.startStudy("glyphs")).toBe(true);
    g.advanceLoop(PRACTICE_EXERCISE_SEC - 1);
    expect(g.state.persistent.aptitude.glyphs.xp.eq(0)).toBe(true);
    expect(magicInstabilityCue(g.state)).toBeNull();
    g.stopStudy();
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.startStudy("glyphs")).toBe(true);
    g.advanceLoop(1);
    expect(g.state.persistent.aptitude.glyphs.xp.toNumber()).toBeCloseTo(27);
    expect(magicInstabilityCue(g.state)).toBe("tingling");
  });

  it("leaves hazardous practice at the same moment while the player is away", () => {
    const g = novice();
    expect(g.startStudy("glyphs")).toBe(true);
    g.advanceLoop(PRACTICE_EXERCISE_SEC - 1);
    g.state.meta.lastSeenAt = Date.now() - 60_000;
    g.applyOfflineProgress();
    expect(g.state.loop.inLoopClockSec).toBe(PRACTICE_EXERCISE_SEC - 1);
    expect(g.state.persistent.aptitude.glyphs.xp.eq(0)).toBe(true);
    expect(g.offlineReport).toBeNull();
    g.advanceLoop(1);
    expect(g.state.persistent.aptitude.glyphs.xp.toNumber()).toBeCloseTo(27);
  });

  it("stops a large clock advance at the fatal release without granting its XP", () => {
    const g = novice();
    expect(g.startStudy("glyphs")).toBe(true);
    g.advanceLoop(10 * PRACTICE_EXERCISE_SEC);
    expect(g.state.loop.inLoopClockSec).toBe(4 * PRACTICE_EXERCISE_SEC);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.persistent.aptitude.glyphs.xp.toNumber()).toBeCloseTo(81);
    expect(g.state.persistent.journal.topics).toContain("knowledge_magic_recoil");
    expect(isSkillKnown(g.state, "magic_sense")).toBe(false);
    g.beginNextLoop();
    skipDialogue(g);
    expect(magicInstabilityCue(g.state)).toBeNull();
    expect(g.state.persistent.aptitude.glyphs.xp.toNumber()).toBeCloseTo(81);
  });

  it("turns repeated recoil into practiced awareness and longer runs", () => {
    const g = novice();
    // Use the long third tier so crossing a mastery boundary cannot end this exercise.
    g.state.persistent.aptitude.glyphs.level = 2;
    g.state.flags.magic_glyphs_tier_2_known = true;
    g.state.flags.magic_glyphs_tier_3_known = true;
    for (let i = 0; i < 5; i++) {
      expect(g.startStudy("glyphs")).toBe(true);
      g.advanceLoop(10 * PRACTICE_EXERCISE_SEC);
      expect(g.state.loop.ended?.cause).toBe("death");
      expect(isSkillKnown(g.state, "magic_sense")).toBe(i >= 2);
      g.beginNextLoop();
      skipDialogue(g);
    }
    expect(getSkillCompetence(g.state, "magic_sense")).toBeGreaterThanOrEqual(10);
    expect(g.startStudy("glyphs")).toBe(true);
    const exerciseSec = magicPracticeTimeLeft(g.state, g.content, "glyphs");
    g.advanceLoop(4 * exerciseSec);
    expect(g.state.loop.ended).toBeNull();
    g.advanceLoop(exerciseSec);
    expect(magicInstabilityCue(g.state)).toBe("critical");
  });

  it("gives ordinary survival death priority over an exact-tie release", () => {
    const g = novice();
    g.state.loop.hydration = 0;
    g.state.loop.health = 3;
    expect(g.startStudy("glyphs")).toBe(true);
    g.advanceLoop(PRACTICE_EXERCISE_SEC);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.loop.inLoopClockSec).toBe(PRACTICE_EXERCISE_SEC);
    expect(g.state.persistent.aptitude.glyphs.xp.eq(0)).toBe(true);
    expect(g.state.persistent.progress["magicSense:fatalWorkings"]).toBeUndefined();
  });
});

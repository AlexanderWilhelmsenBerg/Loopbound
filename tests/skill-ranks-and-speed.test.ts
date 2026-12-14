import { describe, expect, it } from "vitest";
import { effectiveActionTimeSec } from "../src/engine/modifiers";
import { magicPracticeTimeLeft, PRACTICE_EXERCISE_SEC } from "../src/engine/magicInstability";
import { getSkillLearningSnapshot, setSkillCeiling, setSkillCompetence, setSkillKnown } from "../src/engine/skills";
import { veteranTestGame } from "./helpers";

describe("learned Skill ranks and execution speed", () => {
  it("retains instruction separately from the rank reached through practice", () => {
    const g = veteranTestGame();
    const rank = () => getSkillLearningSnapshot(g.state, g.content, "tracking");
    setSkillKnown(g.state, "tracking");
    expect(rank()).toMatchObject({ rank: "Beginner", trainingLimit: "Beginner" });
    setSkillCeiling(g.state, g.content, "tracking", 50);
    setSkillCompetence(g.state, "tracking", 15);
    expect(rank()).toMatchObject({ rank: "Beginner", trainingLimit: "Intermediate" });
    setSkillCompetence(g.state, "tracking", 15.1);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(rank()).toMatchObject({ rank: "Intermediate", trainingLimit: "Intermediate" });
    for (const [level, name] of [[70, "Expert"], [85, "Master"], [100, "Grandmaster"]] as const) {
      setSkillCeiling(g.state, g.content, "tracking", level);
      setSkillCompetence(g.state, "tracking", level);
      expect(rank()).toMatchObject({ rank: name, trainingLimit: name });
    }
  });

  it("shortens every regional survey after Tracking is learned, without discovering any ground", () => {
    const g = veteranTestGame();
    const surveys = Object.values(g.content.actions).filter(action => action.actionKind === "explore");
    expect(surveys.length).toBeGreaterThan(1);
    const duration = () => surveys.map(a => effectiveActionTimeSec(g.state, g.content, a, a.methods[0]));
    const untrained = duration();
    setSkillCompetence(g.state, "tracking", 15);
    expect(duration()).toEqual(untrained);
    setSkillKnown(g.state, "tracking");
    duration().forEach((seconds, index) => {
      expect(seconds).toBeCloseTo(untrained[index] / 1.15);
      expect(g.state.persistent.progress[surveys[index].persistentWork!.key]).toBeUndefined();
    });
  });

  it("doubles sentry sword speed per sixteen competence under the combined cap", () => {
    const g = veteranTestGame();
    const fight = g.content.actions.act_fight_bandit_sentry;
    const sword = fight.methods.find(method => method.id === "method_sword")!;
    const spell = fight.methods.find(method => method.id === "method_evocation")!;
    const time = () => effectiveActionTimeSec(g.state, g.content, fight, sword);
    const first = time();
    const spellTime = effectiveActionTimeSec(g.state, g.content, fight, spell);
    setSkillKnown(g.state, "swordsmanship");
    for (const [points, speed] of [[16, 2], [32, 4], [48, 8], [50, 8]]) {
      setSkillCompetence(g.state, "swordsmanship", points);
      expect(time()).toBeCloseTo(first / speed);
    }
    expect(effectiveActionTimeSec(g.state, g.content, fight, spell)).toBe(spellTime);
    expect(g.state.loop.worldState.sentry_down).not.toBe(true);
  });

  it("settles a shortened exercise once across save/load, charging strain on release", () => {
    const g = veteranTestGame();
    g.state.flags.school_glyphs_known = true;
    g.state.flags.bandit_wall_cleared = true;
    setSkillCompetence(g.state, "magic_sense", 10);
    const timeLeft = () => magicPracticeTimeLeft(g.state, g.content, "glyphs");
    expect(timeLeft()).toBe(PRACTICE_EXERCISE_SEC);
    setSkillKnown(g.state, "magic_sense");
    const duration = PRACTICE_EXERCISE_SEC / 1.1;
    expect(timeLeft()).toBeCloseTo(duration);
    expect(g.startStudy("glyphs")).toBe(true);
    g.advanceLoop(duration / 2);
    g.stopStudy();
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(timeLeft()).toBeCloseTo(duration / 2);
    expect(g.startStudy("glyphs")).toBe(true);
    g.advanceLoop(timeLeft() - 0.01);
    expect(g.state.persistent.aptitude.glyphs.xp.eq(0)).toBe(true);
    g.advanceLoop(0.01);
    expect(g.state.persistent.aptitude.glyphs.studyTimeInvestedSec).toBeCloseTo(duration);
    expect(g.state.persistent.aptitude.glyphs.xp.toNumber()).toBeCloseTo(27);
    expect(g.state.loop.worldState["engine:magicInstability"]).toBeGreaterThan(0);
  });
});

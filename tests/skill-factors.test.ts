import { describe, expect, it } from "vitest";
import { actionProgressionBreakdown, creditFieldFamiliarity, effectiveActionTimeSec } from "../src/engine/modifiers";
import {
  getSkillCompetence, getSkillLearningSnapshot, intermediateFamiliarity,
  learnedSkillSpeed, setSkillCeiling, setSkillCompetence, setSkillKnown,
} from "../src/engine/skills";
import { skipDialogue, veteranTestGame } from "./helpers";

const sword = "swordsmanship";
const watch = "act_practice_watch_swordplay";
const shift = "act_continue_sword_training_with_serah";

describe("training and field execution", () => {
  it.each([25, 30])("takes a high-familiarity 49%% save through Serah's gate at %i", (ceiling) => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";
    g.state.flags.bandit_wall_cleared = true;
    setSkillKnown(g.state, sword);
    setSkillCompetence(g.state, sword, 24.75);
    setSkillCeiling(g.state, g.content, sword, ceiling);
    const reps = g.state.persistent.muscleMemory.lifetimeReps;
    reps.rep_task_act_practice_watch_swordplay = 12;
    reps.rep_task_act_fight_bandit_sentry = 12;
    reps.rep_group_combat = 500;
    expect(g.importSave(g.exportSave())).toBe(true);
    const percent = () => getSkillLearningSnapshot(g.state, g.content, sword)!.progress.percent;
    expect(Math.floor(percent())).toBe(49);
    expect(g.performAction(watch, "m_watch_sword_drill")).toBe(true);
    expect(g.state.loop.activeTask?.totalLoopSec).toBe(900);
    expect(g.queueAction(watch, "m_watch_sword_drill", 5)).toBe(true);
    g.advanceLoop(900);
    expect(getSkillCompetence(g.state, sword)).toBe(ceiling);
    expect(g.activeDialogue?.def.id).toBe("dlg_serah_swordsmanship_source_revealed");
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.queuedCount()).toBe(5);
    skipDialogue(g);
    expect(g.queuedCount()).toBe(0);
    expect(g.state.loop.activeTask).toBeNull();
    for (const id of ["act_demonstrate_swordsmanship_to_serah", "act_learn_measure_and_recovery_from_serah"]) {
      expect(g.performAction(id)).toBe(true);
      g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
      skipDialogue(g);
    }
    const course = g.content.actions[shift];
    expect(actionProgressionBreakdown(g.state, g.content, course, course.methods[0])).toMatchObject({
      training: true, totalSpeed: 1,
    });
    expect(g.performAction(shift)).toBe(true);
    g.advanceLoop(3600);
    expect(percent()).toBeGreaterThan(ceiling * 2);
    expect(g.state.persistent.progress.work_serah_sword_course).toBe(3600);
  });

  it("recognizes a completed watch drill when cancelled attempts filled the bar before recognition", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";
    setSkillCompetence(g.state, sword, 25);
    expect(g.performAction(watch)).toBe(true);
    g.advanceLoop(900);
    skipDialogue(g);
    expect(g.performAction("act_demonstrate_swordsmanship_to_serah")).toBe(true);
  });

  it("keeps deliberate drill gains independent of familiarity, even when queued", () => {
    for (const familiar of [false, true]) {
      const g = veteranTestGame();
      g.state.flags.bandit_wall_cleared = true;
      g.state.loop.worldState.has_sword = true;
      if (familiar) {
        g.state.persistent.muscleMemory.lifetimeReps.rep_task_act_train_swordplay = 12;
        g.state.persistent.muscleMemory.lifetimeReps.rep_group_combat = 300;
      }
      expect(g.performAction("act_train_swordplay")).toBe(true);
      expect(g.queueAction("act_train_swordplay", "m_drill", 5)).toBe(true);
      g.advanceLoop(3600);
      expect(getSkillCompetence(g.state, sword)).toBeCloseTo(3.5);
      expect(g.queuedCount()).toBe(0);
      expect(g.state.loop.activeTask).toBeNull();
    }
  });

  it.each([
    ["swordsmanship", "method_sword"], ["sneaking", "method_slip_past"],
    ["tracking", "Explore"], ["magic_sense", "Study"], ["hunting", "m_hunt_boar_downwind"],
    ["mycology", "m_gather_sema_inkcap"], ["herbology", "m_gather_glassleaf"],
    ["alchemy", "m_brew_known_trail_dressing"],
  ])("multiplies the earned %s technique and new familiarity on %s", (id, work) => {
    const g = veteranTestGame();
    const { state, content } = g;
    const pairs = Object.values(content.actions).flatMap(action => action.methods.map(method => ({ action, method })));
    const { action, method } = pairs.find(({ action, method }) =>
      method.id === work || (method.category ?? action.category) === work)!;
    const speed = () => actionProgressionBreakdown(state, content, action, method).totalSpeed;
    const initial = speed();
    const threshold = content.balance.skillLearning.skills[id].intermediateThreshold ?? 50;
    setSkillKnown(state, id);
    setSkillCeiling(state, content, id, threshold);
    setSkillCompetence(state, id, threshold);
    expect(speed()).toBeCloseTo(initial * 2);
    state.flags[content.skills[id].intermediateTechnique!.flag] = true;
    expect(speed()).toBeCloseTo(initial * 4);
    for (let i = 0; i < 15; i++) creditFieldFamiliarity(state, content, action, method, 1);
    expect(intermediateFamiliarity(state, content, id)).toMatchObject({ speed: 2, reps: 12 });
    expect(speed()).toBeCloseTo(initial * 8);
  });

  it("normalizes all curricula, then starts a fresh factor without changing task or family ledgers", () => {
    const g = veteranTestGame();
    for (const id of Object.keys(g.content.skills)) {
      const threshold = g.content.balance.skillLearning.skills[id].intermediateThreshold ?? 50;
      setSkillKnown(g.state, id);
      setSkillCeiling(g.state, g.content, id, threshold);
      for (const fraction of [0, 0.25, 0.5, 0.99, 1]) {
        setSkillCompetence(g.state, id, fraction * threshold);
        expect(learnedSkillSpeed(g.state, g.content, id)).toBeCloseTo(1 + fraction);
        if (fraction < 1) expect(intermediateFamiliarity(g.state, g.content, id)).toBeNull();
      }
      expect(intermediateFamiliarity(g.state, g.content, id)).toMatchObject({ speed: 1, reps: 0 });
    }
    const fight = g.content.actions.act_fight_bandit_sentry;
    const method = fight.methods.find(m => m.id === "method_sword")!;
    const breakdown = () => actionProgressionBreakdown(g.state, g.content, fight, method);
    const time = () => effectiveActionTimeSec(g.state, g.content, fight, method);
    const reps = g.state.persistent.muscleMemory.lifetimeReps;
    reps.rep_task_act_fight_bandit_sentry = 12;
    reps.rep_group_combat = 500;
    const regular = breakdown().mastery.totalSpeed;
    expect(breakdown().totalSpeed).toBeCloseTo(regular * 2);
    g.state.flags.technique_swordsmanship = true;
    expect(breakdown().totalSpeed).toBeCloseTo(regular * 4);
    const first = time();
    g.state.loop.worldState.has_sword = true;
    expect(g.performAction(fight.id, method.id)).toBe(true);
    g.advanceLoop(first / 2);
    expect(intermediateFamiliarity(g.state, g.content, sword)?.reps).toBeCloseTo(0.5);
    expect(g.importSave(g.exportSave())).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    g.voluntaryReset();
    g.beginNextLoop();
    expect(intermediateFamiliarity(g.state, g.content, sword)?.reps).toBeCloseTo(1);
    expect(intermediateFamiliarity(g.state, g.content, "sneaking")?.reps).toBe(0);
    expect(time()).toBeLessThan(first);
  });
});

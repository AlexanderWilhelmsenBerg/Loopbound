import { describe, expect, it } from "vitest";
import { actionProgressionBreakdown, effectiveActionTimeSec } from "../src/engine/modifiers";
import {
  getSkillCeiling, getSkillCompetence, getSkillLearningSnapshot, hasSkillTechnique,
  raiseSkillCeilingAtLeast, setSkillCeiling, setSkillCompetence, setSkillKnown,
} from "../src/engine/skills";
import { skipDialogue, veteranTestGame } from "./helpers";

type Game = ReturnType<typeof veteranTestGame>;
const village = "village_bellhollow";
const hollow = "amulet_hollow";
const clearing = "witch_clearing";

function finish(g: Game, actionId: string, methodId?: string) {
  expect(g.performAction(actionId, methodId), actionId).toBe(true);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
}

function nextLoop(g: Game) {
  g.voluntaryReset();
  g.beginNextLoop();
  skipDialogue(g);
}

describe("Act I Intermediate skill techniques", () => {
  it.each([
    ["swordsmanship", "Power Slash"], ["sneaking", "Slow Breath"], ["tracking", "Cartography"],
    ["hunting", "Wind Direction"], ["mycology", "Gill Check"], ["herbology", "Clean Cut"],
    ["alchemy", "Cold Fold"], ["magic_sense", "Detect Magic"],
  ])("requires instruction and earned practice for %s before teaching %s", (id, name) => {
    const g = veteranTestGame();
    const technique = g.content.skills[id].intermediateTechnique!;
    const lesson = g.content.actions[technique.lessonActionId];
    g.state.loop.currentRegionId = lesson.regionId;
    g.state.flags.magic_sense_witch_taught = true;
    g.state.persistent.journal.topics.push("topic_brandon_heard_you");
    const firstLimit = getSkillCeiling(g.state, g.content, id);
    const milestone = g.content.balance.skillLearning.skills[id].intermediateThreshold ?? 50;
    setSkillKnown(g.state, id);
    setSkillCompetence(g.state, id, firstLimit);
    expect(technique.name).toBe(name);
    expect(getSkillLearningSnapshot(g.state, g.content, id)?.progress).toEqual({
      from: "Beginner", to: "Intermediate", percent: 100 * (firstLimit / milestone), awaitingTeacher: true,
    });
    expect(g.performAction(lesson.id)).toBe(false);
    expect(raiseSkillCeilingAtLeast(g.state, g.content, id, 70)).toBe(false);
    expect(raiseSkillCeilingAtLeast(g.state, g.content, id, milestone)).toBe(true);
    expect(g.performAction(lesson.id)).toBe(false);
    setSkillCompetence(g.state, id, milestone - 0.1);
    expect(g.performAction(lesson.id)).toBe(false);
    setSkillCompetence(g.state, id, milestone);
    expect(getSkillLearningSnapshot(g.state, g.content, id)?.progress).toMatchObject({ from: "Intermediate", to: undefined });
    finish(g, lesson.id);
    expect(getSkillCompetence(g.state, id)).toBe(milestone);
    expect(hasSkillTechnique(g.state, g.content, id)).toBe(true);
    expect(g.activeDialogue?.def.id).toBe(`dlg_learn_technique_${id}`);
    skipDialogue(g);
    nextLoop(g);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(hasSkillTechnique(g.state, g.content, id)).toBe(true);
  });

  it("keeps earlier valid higher instruction and displays just its active band", () => {
    const g = veteranTestGame();
    setSkillCeiling(g.state, g.content, "tracking", 70);
    setSkillCompetence(g.state, "tracking", 55);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(raiseSkillCeilingAtLeast(g.state, g.content, "tracking", 50)).toBe(true);
    expect(getSkillCeiling(g.state, g.content, "tracking")).toBe(70);
    expect(getSkillLearningSnapshot(g.state, g.content, "tracking")?.progress).toMatchObject({
      from: "Intermediate", to: "Expert",
    });
  });

  it("preserves an earned Intermediate technique from a save on the loop summary", () => {
    const g = veteranTestGame();
    setSkillKnown(g.state, "mycology");
    setSkillCeiling(g.state, g.content, "mycology", 40);
    setSkillCompetence(g.state, "mycology", 21);
    g.state.flags.technique_mycology = true;
    g.voluntaryReset();
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.ended).toBeTruthy();
    expect(hasSkillTechnique(g.state, g.content, "mycology")).toBe(true);
    expect(getSkillLearningSnapshot(g.state, g.content, "mycology")).toMatchObject({
      rank: "Intermediate", competence: 40, ceiling: 40, progress: { to: undefined, percent: 100 },
    });
  });

  it("keeps all sword timing factors independent and gives Power Slash its full 2× at the cap", () => {
    const g = veteranTestGame();
    const fight = g.content.actions.act_fight_bandit_sentry;
    const sword = fight.methods.find(method => method.id === "method_sword")!;
    const spell = fight.methods.find(method => method.id === "method_evocation")!;
    const base = effectiveActionTimeSec(g.state, g.content, fight, sword);
    g.state.persistent.muscleMemory.lifetimeReps.rep_task_act_fight_bandit_sentry = 2;
    g.state.persistent.muscleMemory.lifetimeReps.rep_group_combat = 6;
    setSkillCompetence(g.state, "swordsmanship", 8);
    const breakdown = () => actionProgressionBreakdown(g.state, g.content, fight, sword);
    const result = breakdown();
    expect(result.mastery.taskSpeed).toBeGreaterThan(1);
    expect(result.mastery.groupSpeed).toBeGreaterThan(1);
    expect(result.skillSpeed).toBeCloseTo(Math.SQRT2);
    expect(effectiveActionTimeSec(g.state, g.content, fight, sword)).toBeCloseTo(base / (result.mastery.totalSpeed * result.skillSpeed));
    setSkillCompetence(g.state, "swordsmanship", 50);
    const capped = effectiveActionTimeSec(g.state, g.content, fight, sword);
    const spellTime = effectiveActionTimeSec(g.state, g.content, fight, spell);
    g.state.flags.technique_swordsmanship = true;
    expect(breakdown().techniqueSpeed).toBe(2);
    expect(effectiveActionTimeSec(g.state, g.content, fight, sword)).toBeCloseTo(capped / 2);
    expect(effectiveActionTimeSec(g.state, g.content, fight, spell)).toBe(spellTime);
    expect(g.state.loop.worldState.sentry_down).not.toBe(true);
  });

  it("trains Sneaking by following Brandon for longer on later loops, with one attempt each loop", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = village;
    expect(g.performAction("act_follow_brandon")).toBe(false);
    g.state.persistent.journal.topics.push("poi_bellhollow_back_lanes");
    finish(g, "act_notice_brandon");
    skipDialogue(g);
    finish(g, "act_follow_brandon");
    expect(g.activeDialogue?.def.id).toBe("dlg_brandon_heard_you");
    const learned = getSkillCompetence(g.state, "sneaking");
    expect(learned).toBeGreaterThan(0);
    skipDialogue(g);
    expect(g.performAction("act_follow_brandon")).toBe(false);
    finish(g, "act_ask_brandon_about_timing");
    skipDialogue(g);
    expect(getSkillCeiling(g.state, g.content, "sneaking")).toBe(50);
    expect(getSkillCompetence(g.state, "sneaking")).toBe(learned);

    nextLoop(g);
    g.state.loop.currentRegionId = village;
    expect(g.performAction("act_follow_brandon")).toBe(true);
    const duration = g.state.loop.activeTask!.remainingLoopSec;
    expect(duration).toBeCloseTo(600 + learned * 60);
    g.advanceLoop(duration / 2);
    expect(g.activeDialogue).toBeNull();
    expect(g.importSave(g.exportSave())).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.activeDialogue?.def.id).toBe("dlg_brandon_heard_you");
    skipDialogue(g);
    for (let i = 0; i < 8 && getSkillCompetence(g.state, "sneaking") < 50; i++) {
      nextLoop(g);
      g.state.loop.currentRegionId = village;
      finish(g, "act_follow_brandon");
      skipDialogue(g);
    }
    finish(g, "act_learn_technique_sneaking");
    expect(hasSkillTechnique(g.state, g.content, "sneaking")).toBe(true);
  });

  it("keeps Cartography marks across loops and refuses undiscovered places", () => {
    const g = veteranTestGame();
    g.state.flags.map_known_amulet_hollow = true;
    expect(g.toggleRouteMark(hollow)).toBe(false);
    g.state.flags.technique_tracking = true;
    expect(g.toggleRouteMark("wizard_tower_inner")).toBe(false);
    expect(g.toggleRouteMark(hollow)).toBe(true);
    nextLoop(g);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.isRouteMarked(hollow)).toBe(true);
    expect(g.toggleRouteMark(hollow)).toBe(true);
    expect(g.isRouteMarked(hollow)).toBe(false);
  });

  it("uses earned Detect Magic to open an observation and teacher follow-up", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "wizard_tower_outer";
    expect(g.performAction("act_detect_tower_residue")).toBe(false);
    g.state.flags.magic_sense_witch_taught = true;
    g.state.loop.currentRegionId = clearing;
    setSkillKnown(g.state, "magic_sense");
    setSkillCeiling(g.state, g.content, "magic_sense", 50);
    setSkillCompetence(g.state, "magic_sense", 19);
    for (let i = 0; i < 8 && getSkillCompetence(g.state, "magic_sense") < 50; i++) {
      finish(g, "act_practice_witch_basin_sense");
    }
    expect(getSkillCompetence(g.state, "magic_sense")).toBe(50);
    finish(g, "act_learn_technique_magic_sense");
    skipDialogue(g);
    expect(g.performAction("act_ask_witch_about_tower_pull")).toBe(false);
    g.state.loop.currentRegionId = "wizard_tower_outer";
    finish(g, "act_detect_tower_residue");
    expect(g.state.persistent.journal.topics).toContain("topic_detect_tower_residue");
    g.state.loop.currentRegionId = clearing;
    finish(g, "act_ask_witch_about_tower_pull");
    expect(g.activeDialogue?.def.id).toBe("dlg_ask_witch_about_tower_pull");
  });

  it("lets an earned Detect Magic clue surface at the Hollow after reawakening", () => {
    const g = veteranTestGame();
    g.state.flags.bandit_wall_cleared = true;
    g.state.flags.technique_magic_sense = true;
    g.state.persistent.journal.topics.push("poi_hollow_shrine");
    nextLoop(g);
    expect(g.state.loop.log.some(entry => entry.text.includes("slight pull underfoot"))).toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain("topic_detect_shrine_residue");
    expect(g.performAction("act_detect_shrine_residue")).toBe(true);
  });
});

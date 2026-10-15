import { describe, expect, it } from "vitest";
import { getSkillCeiling, getSkillCompetence, isSkillKnown, setSkillCompetence } from "../src/engine/skills";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import { skipDialogue, veteranTestGame } from "./helpers";

function discover(g: ReturnType<typeof veteranTestGame>, topic: string) {
  g.state.persistent.journal.topics.push(topic);
}

describe("Act-1 mundane field curricula", () => {
  it.each(["tracking", "mycology", "hunting"])("does not convert old discovery or death to %s", (id) => {
    const g = veteranTestGame();
    g.state.persistent.progress.explore_amulet_hollow = 100;
    g.state.persistent.muscleMemory.lifetimeReps.rep_group_exploration = 500;
    g.state = deserializeGameState(serializeGameState(g.state));
    expect(getSkillCompetence(g.state, id)).toBe(0);
    expect(isSkillKnown(g.state, id)).toBe(false);
    expect(getSkillCeiling(g.state, g.content, id)).toBe(15);
    g.endLoop("death"); g.beginNextLoop();
    expect(getSkillCompetence(g.state, id)).toBe(0);
  });

  it.each([
    ["tracking", "poi_hollow_game_trail"], ["mycology", "poi_hollow_herb_banks"],
  ])("starts beginner %s without its own Skill or magic", (id, topic) => {
    const g = veteranTestGame();
    expect(g.performAction(`act_practice_${id}`)).toBe(false);
    discover(g, topic);
    expect(g.performAction(`act_practice_${id}`)).toBe(true);
    g.advanceLoop(600);
    expect(getSkillCompetence(g.state, id)).toBeGreaterThan(0);
    expect(isSkillKnown(g.state, id)).toBe(true);
    expect(g.state.loop.repsThisLoop).toEqual({});
  });

  it("instruction raises the ceiling without minting competence or recognition", () => {
    const g = veteranTestGame(); g.state.loop.currentRegionId = "village_bellhollow";
    expect(g.performAction("act_learn_tracking_from_toren")).toBe(true);
    g.advanceLoop(900); skipDialogue(g);
    expect(getSkillCeiling(g.state, g.content, "tracking")).toBe(50);
    expect(getSkillCompetence(g.state, "tracking")).toBe(0);
    expect(isSkillKnown(g.state, "tracking")).toBe(false);
    g.voluntaryReset(); g.beginNextLoop();
    expect(getSkillCeiling(g.state, g.content, "tracking")).toBe(50);
    expect(g.state.flags.tracking_curriculum_known).toBe(true);
  });

  it("requires actual trail investigation before Hunting instruction", () => {
    const g = veteranTestGame(); setSkillCompetence(g.state, "tracking", 5);
    g.state.loop.currentRegionId = "village_bellhollow";
    expect(g.performAction("act_learn_hunting_from_toren")).toBe(false);
    g.state.loop.currentRegionId = "amulet_hollow"; discover(g, "poi_hollow_game_trail");
    for (let i = 0; i < 2; i++) {
      expect(g.performAction("act_follow_animal_trail")).toBe(true); g.advanceLoop(900);
    }
    expect(g.state.flags.tracked_first_animal).toBe(true);
    const trail = g.content.regions.amulet_hollow.exploration!.milestones
      .find((milestone) => milestone.id === "poi_hollow_game_trail")!;
    expect(trail.requiresClearedBy).toBe("tracked_first_animal");
    expect(g.state.flags[trail.requiresClearedBy!]).toBe(true);
    expect(getSkillCompetence(g.state, "hunting")).toBe(0);
    g.state.loop.currentRegionId = "village_bellhollow";
    expect(g.performAction("act_learn_hunting_from_toren")).toBe(true); g.advanceLoop(1200); skipDialogue(g);
    g.state.loop.currentRegionId = "amulet_hollow";
    expect(g.performAction("act_practice_hunting")).toBe(true); g.advanceLoop(600);
    expect(getSkillCompetence(g.state, "hunting")).toBeGreaterThan(0);
  });

  it("retains partial independent work after cancellation and old-save load", () => {
    const g = veteranTestGame(); discover(g, "poi_hollow_game_trail");
    setSkillCompetence(g.state, "tracking", 5);
    expect(g.performAction("act_follow_animal_trail")).toBe(true); g.advanceLoop(450); g.cancelTask();
    g.state = deserializeGameState(serializeGameState(g.state));
    expect(g.state.persistent.progress.work_first_animal_trail).toBeCloseTo(25);
    expect(g.state.flags.tracked_first_animal).not.toBe(true);
  });

  it("teaches Field Dressing from the market catch before a player's first carcass", () => {
    const g = veteranTestGame(); g.state.loop.currentRegionId = "village_bellhollow";
    expect(g.performAction("act_learn_field_dressing_from_toren")).toBe(false);
    setSkillCompetence(g.state, "hunting", 5);
    expect(g.performAction("act_learn_field_dressing_from_toren")).toBe(true); g.advanceLoop(600); skipDialogue(g);
    expect(g.state.flags.field_dressing_known).toBe(true);
    expect(g.content.skills.field_dressing).toBeUndefined();
    expect(g.state.loop.resources.boar_carcass?.toNumber() ?? 0).toBe(0);
  });
});

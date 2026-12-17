import { describe, expect, it } from "vitest";
import { magicInstabilityCue } from "../src/engine/magicInstability";
import { D } from "../src/engine/num";
import { getSkillCeiling, getSkillCompetence, isSkillKnown, skillCeilingKey } from "../src/engine/skills";
import { skipDialogue, veteranTestGame } from "./helpers";

const sense = "magic_sense";
const draw = "act_overchannel";

function finish(g: ReturnType<typeof veteranTestGame>, action: string, method?: string) {
  expect(g.performAction(action, method), action).toBe(true);
  for (let i = 0; g.state.loop.activeTask && !g.state.loop.ended && i < 5; i++) {
    g.advanceLoop(Math.max(0.001, g.state.loop.activeTask.remainingLoopSec));
    skipDialogue(g);
  }
  expect(g.state.loop.activeTask, `${action}: settled`).toBeNull();
}

function restart(g: ReturnType<typeof veteranTestGame>) {
  if (!g.state.loop.ended) g.voluntaryReset();
  g.beginNextLoop();
  skipDialogue(g);
}

function teachChanneling(g: ReturnType<typeof veteranTestGame>) {
  Object.assign(g.state.flags, { bandit_wall_cleared: true, school_evocation_known: true, school_manaControl_known: true });
  g.state.persistent.aptitude.evocation.level = 1;
  g.state.persistent.aptitude.manaControl.level = 1;
}

describe("Act 1 applied Magic Sense", () => {
  it("keeps a controlled double draw feasible, then learns only from three actually fatal workings", () => {
    const g = veteranTestGame();
    teachChanneling(g);
    for (let loop = 1; loop <= 3; loop++) {
      expect(magicInstabilityCue(g.state)).toBeNull();
      finish(g, draw);
      expect(magicInstabilityCue(g.state)).toBe("lingering");
      finish(g, draw);
      expect(g.state.loop.resources.mana.gte(80)).toBe(true); // The existing force route can still fund itself.
      expect(g.state.loop.ended).toBeNull();
      const before = g.state.persistent.aptitude.evocation.xp.toNumber();
      const manaBefore = g.state.loop.resources.mana;
      finish(g, draw);
      expect(g.state.loop.ended?.cause).toBe("death");
      expect(g.state.loop.resources.mana.eq(manaBefore)).toBe(true);
      expect(g.state.persistent.aptitude.evocation.xp.toNumber()).toBe(before);
      expect(isSkillKnown(g.state, sense)).toBe(loop === 3);
      expect(g.state.persistent.journal.topics).toContain("knowledge_magic_recoil");
      restart(g);
    }
    expect(g.state.persistent.journal.topics).toContain("knowledge_magic_sense");
    expect(magicInstabilityCue(g.state)).toBe("steady");
    finish(g, draw);
    expect(magicInstabilityCue(g.state)).toBe("strained");
    finish(g, "act_firebolt_drill");
    finish(g, "act_firebolt_drill");
    expect(magicInstabilityCue(g.state)).toBe("strained");
    restart(g);
    for (let i = 0; i < 2; i++) {
      finish(g, draw); finish(g, draw); finish(g, draw); restart(g);
    }
    finish(g, draw); finish(g, draw);
    expect(magicInstabilityCue(g.state)).toBe("critical");
    g.state.persistent.journal.topics.push("poi_hollow_spring");
    finish(g, "act_ground_strain_at_spring");
    expect(magicInstabilityCue(g.state)).toBe("strained");
    finish(g, "act_firebolt_drill");
    expect(g.state.loop.ended).toBeNull();
  });

  it("learns from the prior no-control backfire only once its fatal outcome resolves", () => {
    const g = veteranTestGame();
    g.state.flags.school_evocation_known = true;
    g.state.flags.school_manaControl_known = true;
    g.state.persistent.aptitude.evocation.level = 1;
    g.state.persistent.aptitude.manaControl.xp = D(99);
    const before = g.state.persistent.aptitude.evocation.xp.toNumber();
    expect(g.performAction(draw)).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.activeDialogue?.def.id).toBe("dlg_backfire");
    expect(g.state.loop.resources.mana.eq(0)).toBe(true);
    expect(g.state.persistent.aptitude.manaControl.level).toBe(0);
    expect(g.state.persistent.aptitude.manaControl.xp.eq(99)).toBe(true);
    expect(g.state.persistent.aptitude.evocation.xp.toNumber()).toBe(before);
    expect(getSkillCompetence(g.state, sense)).toBe(0);
    skipDialogue(g);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(getSkillCompetence(g.state, sense)).toBeGreaterThan(0);
    expect(isSkillKnown(g.state, sense)).toBe(false);
  });

  it("makes the witch turn a stranger away, then teaches after a qualified basin demonstration that day", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "witch_clearing";
    expect(g.visibleActions().map(a => a.id)).not.toContain("act_ask_witch_about_strain");
    g.state.flags.trail_dressing_recipe_known = true;
    g.state.flags.magic_life_foundation_known = true;
    finish(g, "act_ask_witch_about_strain");
    expect(g.state.persistent.journal.topics).toContain("topic_magic_teacher_terms");
    expect(isSkillKnown(g.state, sense)).toBe(false);
    g.state.loop.resources.water_portion = D(2);
    expect(g.performAction("act_witch_basin_lesson")).toBe(false); // Still needs practical Life and the second scroll.
    g.state.flags.school_life_known = true;
    g.state.flags.magic_life_tier_2_known = true;
    g.state.persistent.aptitude.life.level = 1;
    // The hare has already gone. The witch can still teach at the basin.
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 4 * 3600;
    expect(g.importSave(g.exportSave())).toBe(true);
    g.state.loop.worldState.magic_sense_asked_this_loop = true; // Older saves may still keep this tag.
    g.state.loop.resources.water_portion = D(0);
    expect(g.performAction("act_witch_basin_lesson")).toBe(false);
    g.state.loop.resources.water_portion = D(2);
    finish(g, "act_witch_basin_lesson");
    expect(g.state.loop.resources.water_portion.eq(0)).toBe(true);
    expect(isSkillKnown(g.state, sense)).toBe(true);
    expect(getSkillCompetence(g.state, sense)).toBeGreaterThanOrEqual(10);
    expect(getSkillCeiling(g.state, g.content, sense)).toBe(50);
    expect(g.state.persistent.journal.topics).not.toContain("knowledge_magic_recoil");
    expect(g.performAction("act_witch_basin_lesson")).toBe(false);
    // A player who completed the basin lesson before ranks existed cannot retake it.
    delete g.state.persistent.progress[skillCeilingKey(sense)];
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(getSkillCeiling(g.state, g.content, sense)).toBe(50);
    expect(isSkillKnown(g.state, sense)).toBe(true);
    expect(getSkillCompetence(g.state, sense)).toBeGreaterThanOrEqual(10);
  });

  it("uses trained perception to reveal a grounding place without bypassing the tower", () => {
    const g = veteranTestGame();
    teachChanneling(g);
    g.state.persistent.journal.topics.push("poi_hollow_spring");
    for (let i = 0; i < 5; i++) {
      finish(g, draw); finish(g, draw); finish(g, draw);
      restart(g);
    }
    finish(g, draw); finish(g, draw);
    g.state.loop.currentRegionId = "wizard_tower_outer";
    expect(g.performAction("act_read_tower_spill")).toBe(false);
    g.state.persistent.journal.topics.push("topic_vane_ward_response");
    finish(g, "act_read_tower_spill");
    expect(g.state.persistent.journal.topics).toContain("topic_magic_tower_spill");
    finish(g, "act_ground_strain_at_tower");
    expect(magicInstabilityCue(g.state)).toBe("strained");
    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.state.loop.worldState.ward_released).not.toBe(true);
  });
});

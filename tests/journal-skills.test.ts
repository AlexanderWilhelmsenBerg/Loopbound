import { describe, expect, it } from "vitest";
import { journalSkills } from "../src/content/journalSkills";
import { rememberFatalWorking } from "../src/engine/magicInstability";
import { getSkillCompetence, setSkillCompetence, setSkillKnown } from "../src/engine/skills";
import { journalSkillEntries } from "../src/ui/journalSkillView";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";

function village() {
  const g = veteranTestGame();
  g.state.loop.currentRegionId = "village_bellhollow";
  g.state.flags.bandit_wall_cleared = true;
  return g;
}

describe("Journal skill field notes", () => {
  it("gives every Act I skill a real practice task and a named instructor only after discovery", () => {
    const g = newTestGame();
    expect(journalSkillEntries(g)).toEqual([]);
    expect(Object.keys(journalSkills).sort()).toEqual(Object.keys(g.content.skills).sort());
    for (const [id, guide] of Object.entries(journalSkills)) {
      expect(g.content.npcs[guide.teacher], id).toBeDefined();
      for (const action of guide.lessons ?? []) expect(g.content.actions[action], id).toBeDefined();
      expect(g.content.actions[guide.exercise].methods.some(m =>
        m.skillRelationship?.skillId === id && m.skillRelationship.practice)).toBe(true);
      for (const flag of guide.evidence) expect(g.content.flagsDefined, id).toContain(flag);
      setSkillKnown(g.state, id);
      expect(journalSkillEntries(g).some(s => s.id === id)).toBe(false);
      setSkillCompetence(g.state, id, 1);
      g.state.flags[guide.evidence[0]] = true;
      const entry = journalSkillEntries(g).find(s => s.id === id)!;
      expect(entry.learn).toBeTruthy();
      expect(entry.practice).toBeTruthy();
      expect(entry.teachers.join(" ")).toContain(g.speakerName(guide.teacher));
      expect(entry.technique).toBeUndefined();
    }
  });

  it("keeps instruction and cancelled practice separate from a resolved attempt across save and reset", () => {
    const g = village();
    const drill = "act_practice_quiet_footwork";
    expect(g.performAction("act_learn_quiet_footwork_from_serah")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    expect(journalSkillEntries(g)).toEqual([]);
    expect(g.performAction(drill)).toBe(true);
    g.advanceLoop(120);
    g.cancelTask();
    expect(getSkillCompetence(g.state, "sneaking")).toBeGreaterThan(0);
    expect(journalSkillEntries(g)).toEqual([]);
    expect(g.performAction(drill)).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    const [entry] = journalSkillEntries(g);
    expect(entry.action?.id).toBe("act_learn_listening_step_from_serah");
    expect(entry.teachers.join(" ")).toContain("Serah");
    expect(JSON.stringify(entry)).not.toContain("Brandon");
    g.state.persistent.journal.topics.push("topic_brandon_heard_you");
    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    expect(g.importSave(g.exportSave())).toBe(true);
    const [later] = journalSkillEntries(g);
    expect(later.name).toBe("Sneaking");
    expect(later.teachers.join(" ")).toContain("Brandon");
    expect(later.action).toBeUndefined();
  });

  it("remembers who led the first drill after leaving the yard", () => {
    const g = village();
    expect(g.performAction("act_practice_watch_swordplay", "m_watch_sword_drill")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    expect(journalSkillEntries(g).find(s => s.id === "swordsmanship")?.teachers.join(" ")).toContain("Serah");
  });

  it("does not reveal Magic Sense on the first recoil or give away the witch or basin lesson", () => {
    const g = village();
    for (let i = 1; i <= 3; i++) {
      rememberFatalWorking(g.state, g.content);
      expect(journalSkillEntries(g).length).toBe(i === 3 ? 1 : 0);
    }
    const skills = () => JSON.stringify(journalSkillEntries(g));
    expect(skills()).not.toMatch(/witch|basin|Detect Magic/i);
    g.state.flags.scroll_life_lead = true;
    expect(skills()).toMatch(/witch/i);
    expect(skills()).not.toContain("basin");
    g.state.flags.magic_sense_teacher_terms = true;
    expect(skills()).toContain("two portions");
    expect(skills()).not.toContain("Detect Magic");
  });
});

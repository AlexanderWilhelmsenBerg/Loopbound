import { describe, expect, it } from "vitest";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";
import { setSkillCompetence, getSkillCompetence } from "../src/engine/skills";
import { findKnownRoute } from "../src/ui/knownRoute";
import { skipDialogue, veteranTestGame } from "./helpers";

function approach(prepared = false) {
  const g = veteranTestGame(); g.state.loop.currentRegionId = "forest_path";
  g.state.loop.worldState.path_open = true;
  if (prepared) {
    setSkillCompetence(g.state, "tracking", 5); setSkillCompetence(g.state, "sneaking", 5);
    g.state.flags.camp_patrol_approach_known = true;
  }
  return g;
}
function arrive(g: ReturnType<typeof approach>) {
  expect(g.travelTo("bandit_camp")).toBe(true);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec); skipDialogue(g);
}

describe("Act-1 physical camp access", () => {
  it("starts an unprepared ambush immediately and never awards arrival success", () => {
    const g = approach(); arrive(g);
    expect(g.state.loop.activeTask?.id).toBe("act_camp_guarded_approach");
    expect(g.state.flags.bandit_wall_cleared).not.toBe(true);
    expect(g.state.persistent.journal.topics).toContain("topic_camp_guarded_approach");
    expect(g.state.persistent.journal.topics).not.toContain("topic_wizard_trail");
    expect(g.performAction("act_search_command_tent")).toBe(false);
    g.cancelTask(); expect(g.state.loop.activeTask).not.toBeNull();
    expect(g.travelTo("forest_path")).toBe(false);
    const skills = [getSkillCompetence(g.state, "tracking"), getSkillCompetence(g.state, "sneaking")];
    const reps = { ...g.state.loop.repsThisLoop };
    g.advanceLoop(10);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.loop.inLoopClockSec).toBeCloseTo(610);
    expect(g.state.flags.camp_grimoires_found).not.toBe(true);
    expect(g.state.loop.repsThisLoop).toEqual(reps);
    expect([getSkillCompetence(g.state, "tracking"), getSkillCompetence(g.state, "sneaking")]).toEqual(skills);
  });

  it.each(["sneaking", "tracking", "patrol"])("requires %s independently of generic bandit knowledge", (missing) => {
    const g = approach(true);
    g.state.persistent.journal.topics.push("topic_bandit_movements");
    if (missing === "patrol") delete g.state.flags.camp_patrol_approach_known;
    else setSkillCompetence(g.state, missing, 0);
    arrive(g); expect(g.state.loop.activeTask?.id).toBe("act_camp_guarded_approach");
  });

  it("separates prepared arrival, physical infiltration and the destination clue", () => {
    const g = approach(true); arrive(g);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.worldState.camp_infiltrated).not.toBe(true);
    expect(g.performAction("act_search_command_tent")).toBe(false);
    expect(g.performAction("act_infiltrate_bandit_camp")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec); skipDialogue(g);
    expect(g.state.loop.worldState.camp_infiltrated).toBe(true);
    expect(g.state.flags.bandit_wall_cleared).toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain("topic_wizard_trail");
    expect(g.performAction("act_eavesdrop_camp")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec); skipDialogue(g);
    expect(g.state.loop.log.some(entry => entry.text.includes("wagon orders in the command tent"))).toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain("topic_wizard_trail");
    expect(g.performAction("act_search_command_tent")).toBe(true); g.advanceLoop(1800); skipDialogue(g);
    expect(g.state.persistent.journal.topics).toContain("topic_wizard_trail");
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    expect(g.state.flags.bandit_wall_cleared).toBe(true);
    expect(g.state.loop.worldState.camp_infiltrated).not.toBe(true);
  });

  it("preserves legitimate legacy mid-loop access without granting new knowledge or Skills", () => {
    const g = approach(); g.state.loop.currentRegionId = "bandit_camp";
    g.state.flags.bandit_wall_cleared = true;
    const old = g.exportSave(); expect(g.importSave(old)).toBe(true);
    expect(g.state.loop.worldState.camp_infiltrated).toBe(true);
    expect(getSkillCompetence(g.state, "sneaking")).toBe(0);
    expect(g.state.flags.camp_patrol_approach_known).not.toBe(true);
    expect(g.state.flags.camp_grimoires_found).not.toBe(true);
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    g.state.loop.currentRegionId = "bandit_camp";
    expect(g.performAction("act_search_command_tent")).toBe(false);
  });

  it("cannot launder a newly sprung ambush through save/load", () => {
    const g = approach(); arrive(g);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.worldState.camp_infiltrated).not.toBe(true);
    expect(g.state.loop.activeTask?.id).toBe("act_camp_guarded_approach");
  });

  it("shows a specific route warning only after observation and only for an exposed approach", () => {
    const g = approach();
    expect(g.arrivalWarning("bandit_camp")).toBeNull();
    arrive(g); g.advanceLoop(10); g.beginNextLoop(); skipDialogue(g);
    expect(g.arrivalWarning("bandit_camp")).toMatch(/guarded approach/);
    setSkillCompetence(g.state, "tracking", 5); setSkillCompetence(g.state, "sneaking", 5);
    g.state.flags.camp_patrol_approach_known = true;
    expect(g.arrivalWarning("bandit_camp")).toBeNull();
  });

  it("validates forced starts, warning conditions and destination references", () => {
    const g = approach();
    expect(() => validateEditableContent(cloneContent(g.content))).not.toThrow();
    const c = cloneContent(g.content);
    c.regions.bandit_camp.arrivalEncounter!.actionId = "act_practice_tracking";
    expect(() => validateEditableContent(c)).toThrow(/arrivalEncounter/);
    const d = cloneContent(g.content);
    d.actions.act_camp_guarded_approach.methods[0].danger!.knownIf = [{ type: "journalTopic", topicId: "missing" }];
    expect(() => validateEditableContent(d)).toThrow(/journalTopic/);
  });

  it.each([600, 0.25])("settles fatal completion ties before rewards for %ss clock steps", (step) => {
    const g = approach(); g.state.loop.currentRegionId = "bandit_camp";
    const action = g.content.actions.act_camp_guarded_approach;
    action.methods[0].baseTimeCostSec = 10;
    action.methods[0].grants = [{ type: "setFlag", flag: "test_unearned_reward", value: true }];
    expect(g.performAction(action.id)).toBe(true);
    for (let elapsed = 0; elapsed < 10; elapsed += step) g.advanceLoop(Math.min(step, 10 - elapsed));
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.flags.test_unearned_reward).not.toBe(true);
  });
});

describe("Forest Path return narration", () => {
  it("remembers the discovered blind once per loop without changing access or awarding new intel", () => {
    const g = veteranTestGame();
    g.state.loop.worldState.path_open = true;
    g.state.loop.worldState.sentry_down = true;
    const visit = (region: string) => {
      expect(g.travelTo(region)).toBe(true);
      g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
      skipDialogue(g);
    };
    const reminders = () => g.state.loop.log.filter((entry) => entry.text.includes("The bracken shifts"));
    visit("forest_path");
    expect(reminders()).toHaveLength(0);
    visit("amulet_hollow");
    g.state.persistent.journal.topics.push("poi_forest_path_blind");
    const known = [...g.state.persistent.journal.topics];
    visit("forest_path");
    expect(reminders()).toHaveLength(1);
    expect(g.state.persistent.journal.topics).toEqual(known);
    expect(g.state.flags.camp_patrol_approach_known).not.toBe(true);
    visit("amulet_hollow");
    visit("forest_path");
    expect(reminders()).toHaveLength(1);
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    g.state.loop.worldState.path_open = true;
    g.state.loop.worldState.sentry_down = true;
    visit("forest_path");
    expect(reminders()).toHaveLength(1);
  });
});

describe("Act I mapped route preview", () => {
  it("points from the camp to the tower only via known, currently passable intermediates", () => {
    const g = approach();
    g.state.loop.currentRegionId = "bandit_camp";
    g.state.flags.map_known_wizard_tower_outer = true;
    g.state.persistent.journal.topics.push("topic_wizard_trail");
    g.state.flags.bandit_wall_cleared = true;
    expect(findKnownRoute(g.state, g.content, "wizard_tower_outer")).toEqual([]);
    g.state.flags.map_known_forest_path = true;
    expect(findKnownRoute(g.state, g.content, "wizard_tower_outer")).toEqual(["forest_path", "wizard_tower_outer"]);
    g.state.loop.worldState.path_open = false;
    expect(findKnownRoute(g.state, g.content, "wizard_tower_outer")).toEqual([]);
    expect(g.state.loop.activeTask).toBeNull();
  });
});

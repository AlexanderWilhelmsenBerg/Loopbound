import { describe, expect, it } from "vitest";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";
import {
  actionMasteryBreakdown,
  effectiveActionTimeSec,
  practiceReps,
} from "../src/engine/modifiers";
import { getSkillCeiling, getSkillCompetence } from "../src/engine/skills";
import { serializeGameState } from "../src/engine/serialize";
import { skipDialogue, veteranTestGame } from "./helpers";

const SENTRY = "act_fight_bandit_sentry";
const SLIP = "method_slip_past";
const WATCH = "poi_hollow_west_watch";
const PATROLS = "topic_bandit_movements";
const QUIET = "skill_shadowstep_known";
const QUIET_LESSON = "act_learn_quiet_footwork_from_serah";

function sentryFixture() {
  const g = veteranTestGame();
  g.state.loop.currentRegionId = "amulet_hollow";
  const action = g.content.actions[SENTRY];
  const slip = action.methods.find((method) => method.id === SLIP)!;
  return { g, action, slip };
}

function learnWatch(g: ReturnType<typeof veteranTestGame>): void {
  if (!g.state.persistent.journal.topics.includes(WATCH)) {
    g.state.persistent.journal.topics.push(WATCH);
  }
}

describe("Slice 7 Method discovery and execution boundary", () => {
  it("authors slip-past from exact west-watch Knowledge and quiet footwork only", () => {
    const { slip } = sentryFixture();
    expect(slip.discoveredIf).toEqual([{ type: "journalTopic", topicId: WATCH }]);
    expect(slip.requirements).toEqual([{ type: "flag", flag: QUIET, equals: true }]);
    expect(slip.lockedHint).toBe("a way of moving you have not been taught");
    expect(JSON.stringify(slip)).not.toContain(PATROLS);
    expect(slip.skillRelationship).toEqual({ skillId: "sneaking", performance: "time" });
  });

  it("keeps the Method completely hidden until the exact observation, in either acquisition order", () => {
    const { g, action, slip } = sentryFixture();

    expect(g.methodDiscovered(slip)).toBe(false);
    expect(g.methodAvailable(slip)).toBe(false);
    expect(g.shownLockedMethods(action).map((method) => method.id)).not.toContain(SLIP);

    g.state.persistent.journal.topics.push(PATROLS);
    expect(g.methodDiscovered(slip)).toBe(false);
    expect(g.shownLockedMethods(action).map((method) => method.id)).not.toContain(SLIP);

    g.state.flags[QUIET] = true;
    expect(g.methodDiscovered(slip)).toBe(false);
    expect(g.methodAvailable(slip)).toBe(false);
    expect(g.shownLockedMethods(action).map((method) => method.id)).not.toContain(SLIP);

    learnWatch(g);
    expect(g.methodDiscovered(slip)).toBe(true);
    expect(g.methodAvailable(slip)).toBe(true);
  });

  it("shows a discovered route as unavailable until quiet footwork is learned", () => {
    const { g, action, slip } = sentryFixture();
    learnWatch(g);

    expect(g.methodDiscovered(slip)).toBe(true);
    expect(g.methodAvailable(slip)).toBe(false);
    expect(g.shownLockedMethods(action).map((method) => method.id)).toContain(SLIP);

    g.state.flags[QUIET] = true;
    expect(g.methodAvailable(slip)).toBe(true);
    expect(g.shownLockedMethods(action).map((method) => method.id)).not.toContain(SLIP);
  });

  it("fails closed when an undiscovered Method id is executed directly", () => {
    const { g, slip } = sentryFixture();
    g.state.flags[QUIET] = true;
    const before = {
      clock: g.state.loop.inLoopClockSec,
      world: { ...g.state.loop.worldState },
      reps: { ...g.state.loop.repsThisLoop },
      flags: { ...g.state.flags },
      resources: Object.fromEntries(
        Object.entries(g.state.loop.resources).map(([id, amount]) => [id, amount.toString()]),
      ),
    };

    expect(g.performAction(SENTRY, slip.id)).toBe(false);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.inLoopClockSec).toBe(before.clock);
    expect(g.state.loop.worldState).toEqual(before.world);
    expect(g.state.loop.repsThisLoop).toEqual(before.reps);
    expect(g.state.flags).toEqual(before.flags);
    expect(
      Object.fromEntries(
        Object.entries(g.state.loop.resources).map(([id, amount]) => [id, amount.toString()]),
      ),
    ).toEqual(before.resources);
  });

  it("executes a discovered and available Method through the ordinary action engine", () => {
    const { g, action, slip } = sentryFixture();
    learnWatch(g);
    g.state.flags[QUIET] = true;
    const mastery = actionMasteryBreakdown(g.state, g.content, action, slip);
    const expectedTime = effectiveActionTimeSec(g.state, g.content, action, slip);

    expect(g.performAction(SENTRY, SLIP)).toBe(true);
    expect(g.state.loop.activeTask).toMatchObject({
      kind: "action",
      id: SENTRY,
      methodId: SLIP,
      totalLoopSec: expectedTime,
    });

    g.advanceLoop(expectedTime + 1);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.worldState.sentry_down).toBe(true);
    expect(g.state.loop.worldState.sentry_slipped).toBe(true);
    expect(practiceReps(g.state, mastery.taskRepId)).toBeGreaterThan(0);
    expect(mastery.groupRepId).toBe("rep_group_stealth");
  });

  it("shares exact sentry familiarity while preserving broad Method and Skill distinctions", () => {
    const { g, action, slip } = sentryFixture();
    const sword = action.methods.find((method) => method.id === "method_sword")!;
    const evocation = action.methods.find((method) => method.id === "method_evocation")!;
    const swordMastery = actionMasteryBreakdown(g.state, g.content, action, sword);
    const slipMastery = actionMasteryBreakdown(g.state, g.content, action, slip);

    expect(swordMastery.taskRepId).toBe(slipMastery.taskRepId);
    expect(swordMastery.groupRepId).toBe("rep_group_combat");
    expect(slipMastery.groupRepId).toBe("rep_group_stealth");
    expect(sword.skillRelationship?.skillId).toBe("swordsmanship");
    expect(slip.skillRelationship).toEqual({ skillId: "sneaking", performance: "time" });
    expect(evocation.skillRelationship).toBeUndefined();
  });
});

describe("Slice 7 quiet-footwork source and persistence", () => {
  it("keeps Serah's quiet-footwork lesson separate from her Slice-6 Swordsmanship lesson", () => {
    const g = veteranTestGame();
    const lesson = g.content.actions[QUIET_LESSON];
    const method = lesson.methods[0];
    const swordLesson = g.content.actions.act_learn_measure_and_recovery_from_serah;

    expect(lesson.regionId).toBe("village_bellhollow");
    expect(method.baseTimeCostSec).toBe(900);
    expect(method.mastery).toEqual({ taskRepGain: 0, groupRepGain: 0 });
    expect(method.skillRelationship).toBeUndefined();
    expect(method.grants).toEqual([{ type: "setFlag", flag: QUIET, value: true }]);
    expect(JSON.stringify(lesson)).not.toContain(WATCH);
    expect(JSON.stringify(swordLesson)).not.toContain(QUIET);
  });

  it("teaches only the persistent capability and removes the unfinished lesson afterward", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";
    const swordCompetence = getSkillCompetence(g.state, "swordsmanship");
    const swordCeiling = getSkillCeiling(g.state, g.content, "swordsmanship");
    const repsBefore = { ...g.state.loop.repsThisLoop };

    expect(g.visibleActions().map((action) => action.id)).toContain(QUIET_LESSON);
    expect(g.performAction(QUIET_LESSON, "m_serah_quiet_footwork_lesson")).toBe(true);
    expect(g.state.loop.activeTask?.totalLoopSec).toBe(900);

    g.advanceLoop(901);
    expect(g.state.flags[QUIET]).toBe(true);
    expect(getSkillCompetence(g.state, "swordsmanship")).toBe(swordCompetence);
    expect(getSkillCeiling(g.state, g.content, "swordsmanship")).toBe(swordCeiling);
    expect(g.state.loop.repsThisLoop).toEqual(repsBefore);
    skipDialogue(g);
    expect(g.visibleActions().map((action) => action.id)).not.toContain(QUIET_LESSON);
  });

  it("retains observation and capability across resets without persisting Method discovery", () => {
    const { g, slip } = sentryFixture();
    learnWatch(g);
    g.state.flags[QUIET] = true;
    expect(g.methodAvailable(slip)).toBe(true);

    g.voluntaryReset();
    g.beginNextLoop();

    expect(g.state.flags[QUIET]).toBe(true);
    expect(g.state.persistent.journal.topics).toContain(WATCH);
    expect(g.state.loop.worldState.sentry_down).not.toBe(true);
    expect(g.methodAvailable(slip)).toBe(true);

    const serialized = serializeGameState(g.state);
    expect(serialized).not.toContain("method_slip_past_discovered");
    expect(serialized).not.toMatch(/methodXp|methodXP|methodKnown|discoveredMethods/);
  });
});

describe("Slice 7 editable-content validation", () => {
  it("preserves legacy Methods that omit discoveredIf", () => {
    const { g } = sentryFixture();
    const editable = cloneContent(g.content);
    const sword = editable.actions[SENTRY].methods.find((method) => method.id === "method_sword")!;
    delete sword.discoveredIf;
    expect(() => validateEditableContent(editable)).not.toThrow();
  });

  it("rejects malformed, dangling, undeclared and contradictory discovery authoring", () => {
    const { g } = sentryFixture();

    const empty = cloneContent(g.content);
    empty.actions[SENTRY].methods.find((method) => method.id === SLIP)!.discoveredIf = [];
    expect(() => validateEditableContent(empty)).toThrow(/discoveredIf.*non-empty/i);

    const missingTopic = cloneContent(g.content);
    missingTopic.actions[SENTRY].methods.find((method) => method.id === SLIP)!.discoveredIf = [
      { type: "journalTopic", topicId: "poi_missing_watch" },
    ];
    expect(() => validateEditableContent(missingTopic)).toThrow(/unknown journalTopic/i);

    const missingFlag = cloneContent(g.content);
    missingFlag.actions[SENTRY].methods.find((method) => method.id === SLIP)!.requirements = [
      { type: "flag", flag: "skill_shadowstep_knwon", equals: true },
    ];
    expect(() => validateEditableContent(missingFlag)).toThrow(/undeclared persistent flag/i);

    const contradiction = cloneContent(g.content);
    contradiction.actions[SENTRY].methods.find((method) => method.id === SLIP)!.discoveredIf = [
      { type: "flag", flag: QUIET, equals: false },
    ];
    expect(() => validateEditableContent(contradiction)).toThrow(/contradicts discovery and availability/i);
  });

  it("rejects duplicate Method ids within one parent action", () => {
    const { g } = sentryFixture();
    const editable = cloneContent(g.content);
    editable.actions[SENTRY].methods[1].id = editable.actions[SENTRY].methods[0].id;
    expect(() => validateEditableContent(editable)).toThrow(/repeats Method id/i);
  });
});

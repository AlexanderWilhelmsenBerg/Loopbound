import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { applyFrameworkMetadata } from "../src/content/editableContent";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";
import { conditionMet, allConditionsMet } from "../src/engine/conditions";
import { evaluateEvents, type EffectContext } from "../src/engine/EventEngine";
import { createLoopState } from "../src/engine/LoopManager";
import { actionMasteryBreakdown } from "../src/engine/modifiers";
import { D } from "../src/engine/num";
import { skillPracticeRelevance } from "../src/engine/skillPractice";
import {
  applySkillPractice,
  getSkillCeiling,
  getSkillCompetence,
  getSkillLearningSnapshot,
  isSkillKnown,
  raiseSkillCeilingAtLeast,
  setSkillCeiling,
  setSkillCompetence,
  skillCeilingKey,
  skillKnownKey,
} from "../src/engine/skills";
import type { Condition } from "../src/model/content";
import { skipDialogue, veteranTestGame } from "./helpers";

const SKILL = "swordsmanship";
const SOURCE = "serah_swordsmanship_source_known";
const DEMO = "serah_swordsmanship_demo_complete";

function knowSkill(g: ReturnType<typeof veteranTestGame>, competence = 25): void {
  g.state.persistent.progress[skillKnownKey(SKILL)] = 1;
  setSkillCompetence(g.state, SKILL, competence);
}

function eventContext(g: ReturnType<typeof veteranTestGame>): EffectContext {
  return {
    state: g.state,
    content: g.content,
    showDialogue: () => undefined,
    endLoop: () => undefined,
    grantAptitudeXp: () => undefined,
    grantResource: () => undefined,
    toast: () => undefined,
    playMusicCue: () => undefined,
  };
}

function lessonFixture(competence = 25, ceiling = 25) {
  const g = veteranTestGame();
  knowSkill(g, competence);
  if (ceiling !== 25) expect(setSkillCeiling(g.state, g.content, SKILL, ceiling)).toBe(true);
  g.state.flags[SOURCE] = true;
  g.state.loop.worldState[DEMO] = true;
  g.state.loop.currentRegionId = "village_bellhollow";
  const action = g.content.actions.act_learn_measure_and_recovery_from_serah;
  const method = action.methods.find((candidate) => candidate.id === "m_serah_measure_and_recovery_lesson")!;
  return { g, action, method };
}

describe("Slice 6 generic Skill conditions", () => {
  it("preserves all existing condition semantics while evaluating with content", () => {
    const g = veteranTestGame();
    g.state.flags.test_flag = true;
    g.state.loop.worldState.test_loop_flag = true;
    g.state.persistent.aptitude.evocation.level = 2;
    g.state.persistent.journal.topics.push("topic_test");
    g.state.loop.resources.gold = D(5);
    g.state.loop.currentRegionId = "amulet_hollow";
    setSkillCompetence(g.state, SKILL, 12);

    const existing: Condition[] = [
      { type: "flag", flag: "test_flag", equals: true },
      { type: "loopFlag", flag: "test_loop_flag", equals: true },
      { type: "aptitudeAtLeast", school: "evocation", level: 2 },
      { type: "aptitudeBelow", school: "evocation", level: 3 },
      { type: "journalTopic", topicId: "topic_test" },
      { type: "loopNumberAtLeast", loop: 2 },
      { type: "resourceAtLeast", resourceId: "gold", amount: 5 },
      { type: "skillAtLeast", skillId: SKILL, competence: 12 },
      { type: "journalTopicCountAtLeast", prefix: "topic_", count: 1 },
      { type: "region", regionId: "amulet_hollow" },
    ];

    for (const condition of existing) {
      expect(conditionMet(g.state, g.content, condition)).toBe(true);
    }
    expect(allConditionsMet(g.state, g.content, existing)).toBe(true);
    expect(allConditionsMet(g.state, g.content, [])).toBe(true);
  });

  it("evaluates known, ceiling-below and current-ceiling predicates from authoritative helpers", () => {
    const g = veteranTestGame();
    knowSkill(g, 25);
    expect(conditionMet(g.state, g.content, { type: "skillKnown", skillId: SKILL })).toBe(true);
    expect(conditionMet(g.state, g.content, { type: "skillCeilingBelow", skillId: SKILL, value: 50 })).toBe(true);
    expect(conditionMet(g.state, g.content, { type: "skillAtCurrentCeiling", skillId: SKILL })).toBe(true);

    expect(setSkillCeiling(g.state, g.content, SKILL, 30)).toBe(true);
    expect(conditionMet(g.state, g.content, { type: "skillAtCurrentCeiling", skillId: SKILL })).toBe(false);
    setSkillCompetence(g.state, SKILL, 40);
    expect(conditionMet(g.state, g.content, { type: "skillAtCurrentCeiling", skillId: SKILL })).toBe(true);
  });

  it("fails closed for unknown or malformed Skill ceiling predicates", () => {
    const g = veteranTestGame();
    g.state.persistent.progress["skill:missing:known"] = 1;
    setSkillCompetence(g.state, "missing", 99);
    expect(conditionMet(g.state, g.content, { type: "skillKnown", skillId: "missing" })).toBe(false);
    expect(conditionMet(g.state, g.content, { type: "skillCeilingBelow", skillId: "missing", value: 50 })).toBe(false);
    expect(conditionMet(g.state, g.content, { type: "skillAtCurrentCeiling", skillId: "missing" })).toBe(false);

    const malformed = cloneContent(g.content);
    delete malformed.balance.skillLearning.skills[SKILL];
    expect(conditionMet(g.state, malformed, { type: "skillAtCurrentCeiling", skillId: SKILL })).toBe(false);
    expect(conditionMet(g.state, malformed, { type: "skillCeilingBelow", skillId: SKILL, value: 50 })).toBe(false);
    expect(conditionMet(g.state, g.content, { type: "skillCeilingBelow", skillId: SKILL, value: Number.NaN })).toBe(false);
    expect(conditionMet(g.state, g.content, { type: "skillCeilingBelow", skillId: SKILL, value: 101 })).toBe(false);
  });
});

describe("Slice 6 Serah reveal and demonstration", () => {
  it("teaches a newcomer swordplay in the market yard without supplying a weapon for the sentry", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";
    const drill = "act_practice_watch_swordplay";
    expect(isSkillKnown(g.state, SKILL)).toBe(false);
    expect(g.performAction(drill)).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(isSkillKnown(g.state, SKILL)).toBe(true);
    expect(getSkillCompetence(g.state, SKILL)).toBeGreaterThan(0);
    expect(g.state.loop.worldState.has_sword).not.toBe(true);
    expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(25);
    expect(g.performAction("act_demonstrate_swordsmanship_to_serah")).toBe(false);

    // A returning pupil can reach the plateau during this drill in town.
    setSkillCompetence(g.state, SKILL, 24.97);
    expect(g.performAction(drill)).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    expect(g.state.flags[SOURCE]).toBe(true);
    expect(g.performAction("act_demonstrate_swordsmanship_to_serah")).toBe(true);
  });

  it("opens Serah’s loose-board correction after the footwork drill has taught a real skill", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";
    const correction = "act_learn_listening_step_from_serah";
    const finish = (id: string) => {
      expect(g.performAction(id)).toBe(true);
      g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
      skipDialogue(g);
    };
    finish("act_learn_quiet_footwork_from_serah");
    expect(g.performAction(correction)).toBe(false);
    finish("act_practice_quiet_footwork");
    const before = getSkillCompetence(g.state, "sneaking");
    expect(before).toBeGreaterThan(0);
    finish(correction);
    expect(getSkillCeiling(g.state, g.content, "sneaking")).toBe(50);
    expect(getSkillCompetence(g.state, "sneaking")).toBe(before);
    expect(g.state.persistent.journal.topics).toContain("topic_serah_listening_step");
    expect(g.performAction(correction)).toBe(false);
  });

  it("has an Intermediate teacher for every broad skill in Act I", () => {
    const g = veteranTestGame();
    const taught = new Set<string>();
    for (const event of g.content.storyEvents) {
      if (event.trigger.type !== "actionPerformed") continue;
      for (const effect of event.effects) {
        if (effect.type !== "raiseSkillCeilingAtLeast") continue;
        expect(effect.value).toBeGreaterThan(g.content.balance.skillLearning.skills[effect.skillId].selfTaughtCeiling);
        expect(effect.value).toBeLessThanOrEqual(50);
        taught.add(effect.skillId);
      }
    }
    expect([...taught].sort()).toEqual(Object.keys(g.content.skills).sort());
  });

  it("reveals Serah only at a genuine current Swordsmanship ceiling", () => {
    const plateau = veteranTestGame();
    knowSkill(plateau, 25);
    const fired = evaluateEvents(eventContext(plateau), { kind: "location", regionId: "village_bellhollow" });
    expect(fired).toContain("evt_serah_swordsmanship_source_revealed");
    expect(plateau.state.flags[SOURCE]).toBe(true);
    expect(getSkillCompetence(plateau.state, SKILL)).toBe(25);
    expect(getSkillCeiling(plateau.state, plateau.content, SKILL)).toBe(25);

    const notPlateau = veteranTestGame();
    knowSkill(notPlateau, 25);
    expect(setSkillCeiling(notPlateau.state, notPlateau.content, SKILL, 30)).toBe(true);
    const notFired = evaluateEvents(eventContext(notPlateau), { kind: "location", regionId: "village_bellhollow" });
    expect(notFired).not.toContain("evt_serah_swordsmanship_source_revealed");
    expect(notPlateau.state.flags[SOURCE] ?? false).toBe(false);
  });

  it("does not expose Serah progression actions before the legitimate reveal", () => {
    const g = veteranTestGame();
    knowSkill(g, 25);
    g.state.loop.currentRegionId = "village_bellhollow";
    const ids = g.visibleActions().map((action) => action.id);
    expect(ids).not.toContain("act_demonstrate_swordsmanship_to_serah");
    expect(ids).not.toContain("act_learn_measure_and_recovery_from_serah");

    g.state.flags[SOURCE] = true;
    expect(g.visibleActions().map((action) => action.id)).toContain("act_demonstrate_swordsmanship_to_serah");
  });

  it("gates the demonstration by genuine plateau, takes 300 base seconds, costs nothing and grants no Skill", () => {
    const g = veteranTestGame();
    knowSkill(g, 25);
    g.state.flags[SOURCE] = true;
    g.state.loop.currentRegionId = "village_bellhollow";
    const action = g.content.actions.act_demonstrate_swordsmanship_to_serah;
    const method = action.methods.find((candidate) => candidate.id === "m_demonstrate_self_taught_form")!;
    expect(method.baseTimeCostSec).toBe(300);
    expect(method.costs ?? []).toEqual([]);
    expect(method.skillRelationship).toBeUndefined();

    const before = getSkillCompetence(g.state, SKILL);
    expect(g.performAction(action.id, method.id)).toBe(true);
    expect(g.state.loop.activeTask?.totalLoopSec).toBe(300);
    g.advanceLoop(300);
    expect(getSkillCompetence(g.state, SKILL)).toBe(before);
    expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(25);
    expect(g.state.loop.worldState[DEMO]).toBe(true);
    expect(g.state.loop.log.some((entry) => entry.title === "Serah sees the flaw")).toBe(true);

    const raised = veteranTestGame();
    knowSkill(raised, 25);
    raised.state.flags[SOURCE] = true;
    raised.state.loop.currentRegionId = "village_bellhollow";
    expect(setSkillCeiling(raised.state, raised.content, SKILL, 30)).toBe(true);
    expect(raised.visibleActions().map((candidate) => candidate.id)).not.toContain(action.id);
  });

  it("keeps source knowledge across reset while demonstration completion resets", () => {
    const g = veteranTestGame();
    g.state.flags[SOURCE] = true;
    g.state.loop.worldState[DEMO] = true;
    g.state.loop = createLoopState(g.state, g.content, g.state.loop.loopNumber + 1);
    expect(g.state.flags[SOURCE]).toBe(true);
    expect(g.state.loop.worldState[DEMO] ?? false).toBe(false);
  });
});

describe("Slice 6 teacher-raised ceiling lesson", () => {
  it("authors the approved no-cost lesson with 1800 base seconds and zero Mastery/Skill relationship", () => {
    const { action, method } = lessonFixture();
    expect(method.baseTimeCostSec).toBe(1800);
    expect(method.costs ?? []).toEqual([]);
    expect(method.skillRelationship).toBeUndefined();
    expect(method.mastery).toMatchObject({ taskRepGain: 0, groupRepGain: 0 });
    expect(action.description).toContain("Take her correction back to the drill");
  });

  it("raises C25 to C50 without competence, XP, exact Mastery, broad Mastery or known-state changes", () => {
    const { g, action, method } = lessonFixture();
    const beforeCompetence = getSkillCompetence(g.state, SKILL);
    const beforeKnown = isSkillKnown(g.state, SKILL);
    const beforeMastery = actionMasteryBreakdown(g.state, g.content, action, method);
    const beforeXp = Object.fromEntries(
      Object.entries(g.state.loop.xpGainedThisLoop).map(([id, value]) => [id, value.toString()])
    );
    const beforeResources = Object.fromEntries(
      Object.entries(g.state.loop.resources).map(([id, value]) => [id, value.toString()])
    );

    expect(g.performAction(action.id, method.id)).toBe(true);
    expect(g.state.loop.activeTask?.totalLoopSec).toBe(1800);
    g.advanceLoop(1800);

    const afterMastery = actionMasteryBreakdown(g.state, g.content, action, method);
    expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(50);
    expect(getSkillCompetence(g.state, SKILL)).toBe(beforeCompetence);
    expect(isSkillKnown(g.state, SKILL)).toBe(beforeKnown);
    expect(afterMastery.taskReps).toBe(beforeMastery.taskReps);
    expect(afterMastery.groupReps).toBe(beforeMastery.groupReps);
    expect(Object.fromEntries(
      Object.entries(g.state.loop.xpGainedThisLoop).map(([id, value]) => [id, value.toString()])
    )).toEqual(beforeXp);
    expect(Object.fromEntries(
      Object.entries(g.state.loop.resources).map(([id, value]) => [id, value.toString()])
    )).toEqual(beforeResources);
    expect(g.state.loop.log.some((entry) => entry.title === "Learning potential raised")).toBe(true);
    expect(g.state.loop.log).toContainEqual(
      expect.objectContaining({
        text: "Serah marked the point where you overreach. Her Intermediate sword drill can be practiced with the watch or with the scavenged sword.",
      })
    );
    expect(g.state.loop.log.map((entry) => entry.text).join(" ")).not.toMatch(
      /further suitable practice can teach|practice is teaching you again|more room to teach/i
    );
    expect(g.content.actions.act_learn_measure_and_recovery_from_serah.methods[0].skillRelationship).toBeUndefined();
  });

  it.each([
    [25, 25, 50],
    [40, 25, 50],
    [55, 25, 50],
  ])("preserves competence %s while raising ceiling %s to %s", (competence, ceiling, expectedCeiling) => {
    const { g, action, method } = lessonFixture(competence, ceiling);
    expect(g.performAction(action.id, method.id)).toBe(true);
    g.advanceLoop(1800);
    expect(getSkillCompetence(g.state, SKILL)).toBe(competence);
    expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(expectedCeiling);
  });

  it("keeps S55/C50 at the authoritative limit without false player-visible learning-headroom feedback", () => {
    const { g, action, method } = lessonFixture(55, 25);
    expect(g.performAction(action.id, method.id)).toBe(true);
    g.advanceLoop(1800);
    expect(getSkillLearningSnapshot(g.state, g.content, SKILL)?.state).toBe("Self-taught limit reached");

    const playerVisibleCompletion = g.state.loop.log.map((entry) => entry.text).join(" ");
    expect(playerVisibleCompletion).toContain(
      "Serah marked the point where you overreach. Her Intermediate sword drill can be practiced with the watch or with the scavenged sword."
    );
    expect(playerVisibleCompletion).not.toMatch(
      /further suitable practice can teach|practice is teaching you again|more room to teach/i
    );

    const lessonLines = g.content.dialogues.dlg_serah_swordsmanship_lesson_complete.lines
      .map((line) => line.text)
      .join(" ");
    expect(lessonLines).not.toMatch(/practice can teach you again/i);
  });

  it("is monotonic, idempotent, preserves higher valid ceilings and rejects invalid targets", () => {
    const g = veteranTestGame();
    knowSkill(g, 25);
    expect(raiseSkillCeilingAtLeast(g.state, g.content, SKILL, 50)).toBe(true);
    expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(50);
    expect(raiseSkillCeilingAtLeast(g.state, g.content, SKILL, 50)).toBe(true);
    expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(50);

    expect(setSkillCeiling(g.state, g.content, SKILL, 60)).toBe(true);
    expect(raiseSkillCeilingAtLeast(g.state, g.content, SKILL, 50)).toBe(true);
    expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(60);

    for (const invalid of [0, -1, 101, Number.NaN, Number.POSITIVE_INFINITY]) {
      const before = getSkillCeiling(g.state, g.content, SKILL);
      expect(raiseSkillCeilingAtLeast(g.state, g.content, SKILL, invalid)).toBe(false);
      expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(before);
    }
    expect(raiseSkillCeilingAtLeast(g.state, g.content, "missing", 50)).toBe(false);
  });

  it("resolves missing or malformed stored ceilings safely before applying the monotonic raise", () => {
    const g = veteranTestGame();
    knowSkill(g, 25);
    delete g.state.persistent.progress[skillCeilingKey(SKILL)];
    expect(raiseSkillCeilingAtLeast(g.state, g.content, SKILL, 50)).toBe(true);
    expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(50);

    (g.state.persistent.progress as Record<string, unknown>)[skillCeilingKey(SKILL)] = "broken";
    expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(25);
    expect(raiseSkillCeilingAtLeast(g.state, g.content, SKILL, 50)).toBe(true);
    expect(getSkillCeiling(g.state, g.content, SKILL)).toBe(50);
  });

  it("releases no historical overflow and requires fresh adaptive practice", () => {
    const g = veteranTestGame();
    knowSkill(g, 25);
    const drill = g.content.actions.act_train_swordplay.methods.find((candidate) => candidate.id === "m_drill")!;
    const capped = applySkillPractice(g.state, g.content, drill, 36_000, 1)!;
    expect(capped).toMatchObject({ before: 25, after: 25, gain: 0, reason: "selfTaughtLimit" });

    expect(raiseSkillCeilingAtLeast(g.state, g.content, SKILL, 50)).toBe(true);
    expect(getSkillCompetence(g.state, SKILL)).toBe(25);

    const fresh = applySkillPractice(g.state, g.content, drill, 3_600, 1)!;
    expect(fresh.before).toBe(25);
    expect(fresh.after).toBeCloseTo(25 + g.content.balance.skillLearning.skills[SKILL].baseRatePerEffectiveHour, 10);
    expect(fresh.gain).toBeGreaterThan(0);
  });

  it("only acknowledges renewed learning after a resolved positive Skill gain, exactly once", () => {
    const { g, action, method } = lessonFixture();
    expect(g.performAction(action.id, method.id)).toBe(true);
    g.advanceLoop(1800);
    expect(g.state.loop.log.some((entry) => entry.text === "Practice is teaching you again.")).toBe(false);

    skipDialogue(g);
    g.state.loop.currentRegionId = "amulet_hollow";
    g.state.loop.worldState.has_sword = true;
    expect(g.performAction("act_train_swordplay", "m_drill")).toBe(true);
    g.advanceLoop(600);
    expect(g.state.loop.log.filter((entry) => entry.text === "Practice is teaching you again.")).toHaveLength(1);

    expect(g.performAction("act_train_swordplay", "m_drill")).toBe(true);
    g.advanceLoop(600);
    expect(g.state.loop.log.filter((entry) => entry.text === "Practice is teaching you again.")).toHaveLength(1);
  });

  it("does not lose the renewed-learning acknowledgement when the first productive attempt is cancelled", () => {
    const { g, action, method } = lessonFixture();
    expect(g.performAction(action.id, method.id)).toBe(true);
    g.advanceLoop(1800);
    skipDialogue(g);

    g.state.loop.currentRegionId = "amulet_hollow";
    g.state.loop.worldState.has_sword = true;

    expect(g.performAction("act_train_swordplay", "m_drill")).toBe(true);
    g.advanceLoop(60);
    expect(getSkillCompetence(g.state, SKILL)).toBeGreaterThan(25);
    g.cancelTask();
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.log.filter((entry) => entry.text === "Practice is teaching you again.")).toHaveLength(0);

    expect(g.performAction("act_train_swordplay", "m_drill")).toBe(true);
    g.advanceLoop(600);
    expect(g.state.loop.log.filter((entry) => entry.text === "Practice is teaching you again.")).toHaveLength(1);

    expect(g.performAction("act_train_swordplay", "m_drill")).toBe(true);
    g.advanceLoop(600);
    expect(g.state.loop.log.filter((entry) => entry.text === "Practice is teaching you again.")).toHaveLength(1);
  });

  it("does not make an already challenge-irrelevant west sentry educational again", () => {
    const g = veteranTestGame();
    knowSkill(g, 25);
    expect(raiseSkillCeilingAtLeast(g.state, g.content, SKILL, 50)).toBe(true);
    const action = g.content.actions.act_fight_bandit_sentry;
    const method = action.methods.find((candidate) => candidate.id === "method_sword")!;
    expect(skillPracticeRelevance(g.state, g.content, action, method)).toBe(0);
    const before = getSkillCompetence(g.state, SKILL);
    const result = applySkillPractice(g.state, g.content, method, 600, 0)!;
    expect(result).toMatchObject({ gain: 0, reason: "challengeIrrelevant" });
    expect(getSkillCompetence(g.state, SKILL)).toBe(before);
  });

  it("hides both progression actions once the resolved ceiling is at least 50", () => {
    const g = veteranTestGame();
    knowSkill(g, 25);
    g.state.flags[SOURCE] = true;
    g.state.loop.worldState[DEMO] = true;
    g.state.loop.currentRegionId = "village_bellhollow";
    expect(raiseSkillCeilingAtLeast(g.state, g.content, SKILL, 50)).toBe(true);
    const ids = g.visibleActions().map((action) => action.id);
    expect(ids).not.toContain("act_demonstrate_swordsmanship_to_serah");
    expect(ids).not.toContain("act_learn_measure_and_recovery_from_serah");
  });
});

describe("Slice 6 editable validation", () => {
  it("accepts shipped generic conditions/effect and rejects unknown Skill references", () => {
    const base = applyFrameworkMetadata(loadContent());
    expect(() => validateEditableContent(cloneContent(base))).not.toThrow();

    const invalidCondition = cloneContent(base);
    invalidCondition.actions.act_train_swordplay.visibleIf = [
      { type: "skillAtCurrentCeiling", skillId: "missing" },
    ];
    expect(() => validateEditableContent(invalidCondition)).toThrow(/unknown Skill/i);

    const invalidEffect = cloneContent(base);
    invalidEffect.storyEvents.push({
      id: "evt_bad_skill_ceiling",
      trigger: { type: "loopStart" },
      effects: [{ type: "raiseSkillCeilingAtLeast", skillId: "missing", value: 50 }],
    });
    expect(() => validateEditableContent(invalidEffect)).toThrow(/unknown Skill/i);
  });

  it("rejects invalid editable ceiling condition/effect targets", () => {
    const base = applyFrameworkMetadata(loadContent());

    for (const invalid of [0, -1, 101, Number.NaN, Number.POSITIVE_INFINITY]) {
      const condition = cloneContent(base);
      condition.actions.act_train_swordplay.visibleIf = [
        { type: "skillCeilingBelow", skillId: SKILL, value: invalid },
      ];
      expect(() => validateEditableContent(condition)).toThrow(/skillCeilingBelow.*value/i);

      const effect = cloneContent(base);
      effect.storyEvents.push({
        id: "evt_bad_skill_ceiling_target",
        trigger: { type: "loopStart" },
        effects: [{ type: "raiseSkillCeilingAtLeast", skillId: SKILL, value: invalid }],
      });
      expect(() => validateEditableContent(effect)).toThrow(/raiseSkillCeilingAtLeast.*value/i);
    }
  });
});

import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { applyFrameworkMetadata } from "../src/content/editableContent";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";
import { buildContentIndex } from "../src/engine/contentLoader";
import { conditionMet } from "../src/engine/conditions";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import { getSkillCompetence, skillCompetenceKey } from "../src/engine/skills";
import { effectiveActionTimeSec } from "../src/engine/modifiers";
import type { ContentPack } from "../src/model/content";
import { veteranTestGame, newTestGame } from "./helpers";

const SWORDSMANSHIP = "swordsmanship";
const SWORDSMANSHIP_KEY = skillCompetenceKey(SWORDSMANSHIP);

describe("Slice 4 mundane Skill foundation", () => {
  it("indexes Swordsmanship alongside the Sneaking foundation and preserves its per-Skill balance", () => {
    const content = loadContent();
    expect(content.skills[SWORDSMANSHIP]).toMatchObject({
      id: SWORDSMANSHIP,
      name: "Swordsmanship",
      description: expect.stringContaining("sword drills"),
    });
    expect(Object.keys(content.skills)).toEqual([SWORDSMANSHIP, "sneaking", "tracking", "mycology", "magic_sense", "hunting", "herbology", "alchemy"]);
    expect(content.balance.skillLearning.skills[SWORDSMANSHIP]).toEqual({
      selfTaughtCeiling: 25,
      baseRatePerEffectiveHour: 3.5,
      plateauSnap: 0.05,
    });
    expect(content.actions.act_train_swordplay.methods[0].skillRelationship).toMatchObject({
      skillId: SWORDSMANSHIP,
      performance: "time",
      practice: { quality: 1, challengeProfileId: "adaptive_self_practice" },
    });

    const authoredTypes: string[] = [];
    const visit = (node: unknown): void => {
      if (Array.isArray(node)) return void node.forEach(visit);
      if (!node || typeof node !== "object") return;
      const record = node as Record<string, unknown>;
      if (typeof record.type === "string") authoredTypes.push(record.type);
      Object.values(record).forEach(visit);
    };
    visit(content);
    expect(new Set(authoredTypes.filter((type) => /skill/i.test(type)))).toEqual(
      new Set([
        "skillAtLeast",
        "skillKnown",
        "skillRankAtLeast",
        "skillRankBelow",
        "skillCeilingAtLeast",
        "skillCeilingBelow",
        "skillAtCurrentCeiling",
        "raiseSkillCeilingAtLeast",
      ])
    );
  });

  it("resolves fresh and pre-Slice-4 saves to zero without historical conversion", () => {
    const fresh = newTestGame();
    expect(getSkillCompetence(fresh.state, SWORDSMANSHIP)).toBe(0);
    expect(SWORDSMANSHIP_KEY in fresh.state.persistent.progress).toBe(false);

    const old = veteranTestGame();
    old.state.persistent.muscleMemory.lifetimeReps.rep_task_act_fight_bandit_sentry = 999;
    old.state.persistent.muscleMemory.lifetimeReps.rep_group_combat = 999;
    old.state.persistent.aptitude.evocation.level = 5;
    old.state.flags.sentry_defeated = true;
    old.state.persistent.achievements.push("veteran");
    old.state.persistent.unlockedRegions.push("bandit_camp");
    old.state.persistent.journal.topics.push("topic_bandit_patterns");
    delete old.state.persistent.progress[SWORDSMANSHIP_KEY];

    const restored = deserializeGameState(serializeGameState(old.state));
    expect(getSkillCompetence(restored, SWORDSMANSHIP)).toBe(0);
    expect(SWORDSMANSHIP_KEY in restored.persistent.progress).toBe(false);
  });

  it("persists artificial competence across a real loop reset and preserves fractions", () => {
    const g = veteranTestGame();
    g.state.persistent.progress[SWORDSMANSHIP_KEY] = 2.75;
    g.state.loop.resources.wood = g.state.loop.resources.wood.add(5);

    g.voluntaryReset();
    g.beginNextLoop();

    expect(getSkillCompetence(g.state, SWORDSMANSHIP)).toBe(2.75);
    expect(g.state.loop.resources.wood.toNumber()).toBe(0);

    const restored = deserializeGameState(serializeGameState(g.state));
    expect(getSkillCompetence(restored, SWORDSMANSHIP)).toBe(2.75);
  });

  it.each([
    ["negative", -1],
    ["string", "12"],
    ["object", { value: 12 }],
    ["null", null],
  ])("repairs persisted malformed %s competence to zero without granting progress", (_label, malformed) => {
    const g = veteranTestGame();
    (g.state.persistent.progress as Record<string, unknown>)[SWORDSMANSHIP_KEY] = malformed;

    const repaired = deserializeGameState(serializeGameState(g.state));
    expect(getSkillCompetence(repaired, SWORDSMANSHIP)).toBe(0);
    expect(SWORDSMANSHIP_KEY in repaired.persistent.progress).toBe(false);
  });

  it("fails closed for non-finite in-memory competence", () => {
    const g = veteranTestGame();
    for (const malformed of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      (g.state.persistent.progress as Record<string, unknown>)[SWORDSMANSHIP_KEY] = malformed;
      expect(getSkillCompetence(g.state, SWORDSMANSHIP)).toBe(0);
    }
  });

  it("evaluates skillAtLeast below, at and above threshold and fails closed on malformed input", () => {
    const g = veteranTestGame();
    g.state.persistent.progress[SWORDSMANSHIP_KEY] = 3.5;

    expect(conditionMet(g.state, g.content, { type: "skillAtLeast", skillId: SWORDSMANSHIP, competence: 4 })).toBe(false);
    expect(conditionMet(g.state, g.content, { type: "skillAtLeast", skillId: SWORDSMANSHIP, competence: 3.5 })).toBe(true);
    expect(conditionMet(g.state, g.content, { type: "skillAtLeast", skillId: SWORDSMANSHIP, competence: 2 })).toBe(true);

    delete g.state.persistent.progress[SWORDSMANSHIP_KEY];
    expect(conditionMet(g.state, g.content, { type: "skillAtLeast", skillId: SWORDSMANSHIP, competence: 0.5 })).toBe(false);
    expect(conditionMet(g.state, g.content, { type: "skillAtLeast", skillId: "", competence: 1 } as never)).toBe(false);
    g.state.persistent.progress[skillCompetenceKey(" ")] = 5;
    expect(conditionMet(g.state, g.content, { type: "skillAtLeast", skillId: " ", competence: 1 } as never)).toBe(false);
    expect(getSkillCompetence(g.state, " ")).toBe(0);
    expect(conditionMet(g.state, g.content, { type: "skillAtLeast", skillId: SWORDSMANSHIP, competence: Number.NaN } as never)).toBe(false);
  });

  it("keeps resolved/editable Skills and Skill conditions through clone/import validation", () => {
    const content = applyFrameworkMetadata(loadContent());
    const edited = cloneContent(content);
    edited.actions.act_fight_bandit_sentry.visibleIf = [
      ...(edited.actions.act_fight_bandit_sentry.visibleIf ?? []),
      { type: "skillAtLeast", skillId: SWORDSMANSHIP, competence: 1.25 },
    ];

    const restored = validateEditableContent(JSON.parse(JSON.stringify(edited)));
    expect(restored.skills[SWORDSMANSHIP].name).toBe("Swordsmanship");
    expect(restored.actions.act_fight_bandit_sentry.visibleIf).toContainEqual({
      type: "skillAtLeast",
      skillId: SWORDSMANSHIP,
      competence: 1.25,
    });
  });

  it("rejects unknown Skill references and invalid thresholds in editable content", () => {
    const base = applyFrameworkMetadata(loadContent());
    for (const condition of [
      { type: "skillAtLeast", skillId: "missing_skill", competence: 1 },
      { type: "skillAtLeast", skillId: SWORDSMANSHIP, competence: 0 },
      { type: "skillAtLeast", skillId: SWORDSMANSHIP, competence: -1 },
      { type: "skillAtLeast", skillId: SWORDSMANSHIP, competence: Number.NaN },
      { type: "skillAtLeast", skillId: SWORDSMANSHIP, competence: "1" },
    ]) {
      const edited = cloneContent(base);
      edited.actions.act_fight_bandit_sentry.visibleIf = [condition as never];
      expect(() => validateEditableContent(edited)).toThrow(/Skill|skillAtLeast|competence/i);
    }
  });

  it("rejects malformed resolved Skill definitions", () => {
    const base = applyFrameworkMetadata(loadContent());
    for (const mutate of [
      (skill: { id: string; name: string; description: string }) => { skill.id = ""; },
      (skill: { id: string; name: string; description: string }) => { skill.name = " "; },
      (skill: { id: string; name: string; description: string }) => { skill.description = ""; },
    ]) {
      const edited = cloneContent(base);
      mutate(edited.skills[SWORDSMANSHIP]);
      expect(() => validateEditableContent(edited)).toThrow(/Skill/i);
    }
  });

  it("rejects duplicate Skill definitions during normal pack composition", () => {
    const content = loadContent();
    const skill = content.skills[SWORDSMANSHIP];
    const packs: ContentPack[] = [
      { packId: "a", version: 1, skills: [skill] },
      { packId: "b", version: 1, skills: [{ ...skill }] },
    ];
    expect(() => buildContentIndex(content.balance, packs)).toThrow(/duplicate skill id "swordsmanship"/i);
  });

  it("artificial non-zero Swordsmanship does not alter current action timing", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "amulet_hollow";
    const action = g.content.actions.act_gather_wood;
    const method = action.methods[0];
    const before = effectiveActionTimeSec(g.state, g.content, action, method);
    g.state.persistent.progress[SWORDSMANSHIP_KEY] = 999;
    const after = effectiveActionTimeSec(g.state, g.content, action, method);
    expect(after).toBe(before);
  });
});

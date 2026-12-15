import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

/** The CLI validator is the only gate content sees before it ships, and it can
 * only be exercised the way content authors exercise it: as a process over a
 * tree of JSON. Copy the real tree, break one id, and check it says so. */
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

let sandbox: string;

function validate(): { status: number | null; output: string } {
  const structural = spawnSync(process.execPath, [join(sandbox, "content-schema/validate.mjs")], {
    encoding: "utf8",
  });
  if (structural.status !== 0) {
    return { status: structural.status, output: `${structural.stdout}${structural.stderr}` };
  }
  const semantics = spawnSync(process.execPath, [join(sandbox, "content-schema/validate-action-semantics.mjs")], {
    encoding: "utf8",
  });
  return {
    status: semantics.status,
    output: `${structural.stdout}${structural.stderr}${semantics.stdout}${semantics.stderr}`,
  };
}

function patchPack(relPath: string, patch: (pack: any) => void): void {
  const file = join(sandbox, relPath);
  const pack = JSON.parse(readFileSync(file, "utf8"));
  patch(pack);
  writeFileSync(file, JSON.stringify(pack, null, 2));
}

describe("content-schema/validate.mjs", () => {
  beforeAll(() => {
    sandbox = mkdtempSync(join(tmpdir(), "loopbound-validator-"));
    mkdirSync(join(sandbox, "src"), { recursive: true });
    cpSync(join(root, "content-schema"), join(sandbox, "content-schema"), { recursive: true });
  });

  beforeEach(() => {
    cpSync(join(root, "src/content"), join(sandbox, "src/content"), { recursive: true });
  });

  afterAll(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  it("passes on the shipped content, so later failures mean the edit", () => {
    const { status, output } = validate();
    expect(output).toContain("Content valid");
    expect(status).toBe(0);
  });

  it.each(["missing", "non-numeric", "non-finite", "zero", "negative"])(
    "rejects %s task hardCapReps in repository content",
    (kind) => {
      const file = join(sandbox, "src/content/balance.json");
      if (kind === "non-finite") {
        const raw = readFileSync(file, "utf8").replace('"hardCapReps": 12', '"hardCapReps": 1e9999');
        writeFileSync(file, raw);
      } else {
        patchPack("src/content/balance.json", (pack) => {
          if (kind === "missing") delete pack.mastery.task.hardCapReps;
          if (kind === "non-numeric") pack.mastery.task.hardCapReps = "12";
          if (kind === "zero") pack.mastery.task.hardCapReps = 0;
          if (kind === "negative") pack.mastery.task.hardCapReps = -1;
        });
      }
      const { status, output } = validate();
      expect(status).toBe(1);
      expect(output).toContain("hardCapReps");
    },
  );

  it.each(["zero", "nonfinite", "badkey", "surveyAlias", "overgoal"])(
    "rejects %s persistent work definitions in repository content",
    (bad) => {
      patchPack("src/content/core.json", (pack) => {
        const action = pack.actions.find((a: { id: string }) => a.id === "act_train_swordplay");
        action.persistentWork = { key: "work_test_research", goal: 100, unitsPerAction: 10 };
        if (bad === "zero") action.persistentWork.goal = 0;
        if (bad === "nonfinite") action.persistentWork.unitsPerAction = "1e9999";
        if (bad === "badkey") action.persistentWork.key = "explore_<unknown>";
        if (bad === "surveyAlias") action.persistentWork.key = "explore_amulet_hollow";
        if (bad === "overgoal") action.persistentWork.unitsPerAction = 101;
      });
      const { status, output } = validate();
      expect(status).toBe(1);
      expect(output).toContain("persistentWork");
    },
  );

  it("rejects duplicate research keys across authored actions", () => {
    patchPack("src/content/core.json", (pack) => {
      const first = pack.actions.find((a: { id: string }) => a.id === "act_train_swordplay");
      const second = pack.actions.find((a: { id: string }) => a.id === "act_gather_wood");
      first.persistentWork = { key: "work_duplicate", goal: 10, unitsPerAction: 2 };
      second.persistentWork = { key: "work_duplicate", goal: 10, unitsPerAction: 2 };
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("duplicate persistentWork key");
  });

  it("rejects a region condition naming a region that does not exist", () => {
    patchPack("src/content/story/bandit-camp.json", (pack) => {
      const ambush = pack.storyEvents.find((e: { id: string }) => e.id === "evt_bandit_ambush");
      ambush.conditions = ambush.conditions.map((c: { type: string }) =>
        c.type === "region" ? { type: "region", regionId: "amulet_hollw" } : c
      );
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown region "amulet_hollw"');
  });

  it("rejects invalid action category, exertion and persistence semantics", () => {
    patchPack("src/content/core.json", (pack) => {
      const gather = pack.actions.find((a: { id: string }) => a.id === "act_gather_wood");
      gather.category = "Danger";
      gather.exertion = "Risky";
      gather.persistence = ["persistentMastery", "forever"];
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown category "Danger"');
    expect(output).toContain('unknown exertion "Risky"');
    expect(output).toContain('unknown persistence semantic "forever"');
  });

  it("requires explicit semantics on repository-authored actions, travel and study", () => {
    patchPack("src/content/core.json", (pack) => {
      delete pack.actions[0].category;
      delete pack.regions[0].travelEdges[0].exertion;
      delete pack.schools[0].studySemantics.persistence;
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("missing category");
    expect(output).toContain("missing exertion");
    expect(output).toContain("missing persistence[]");
  });

  it("allows category/exertion method overrides but rejects persistence overrides", () => {
    patchPack("src/content/story/hollow.json", (pack) => {
      const sentry = pack.actions.find((a: { id: string }) => a.id === "act_fight_bandit_sentry");
      const sword = sentry.methods.find((m: { id: string }) => m.id === "method_sword");
      sword.category = "Combat";
      sword.exertion = "Heavy";
      sword.persistence = ["persistentMastery"];
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("methods cannot override persistence semantics");
    expect(output).not.toContain("unknown category");
    expect(output).not.toContain("unknown exertion");
  });

  it("rejects journalTopic and resourceAtLeast conditions naming ids that do not exist", () => {
    patchPack("src/content/story/bandit-camp.json", (pack) => {
      const raid = pack.actions.find((a: { id: string }) => a.id === "act_dawn_raid");
      raid.visibleIf = [{ type: "journalTopic", topicId: "topic_bandit_movments" }];
      raid.methods[0].requirements = [{ type: "resourceAtLeast", resourceId: "manna", amount: 1 }];
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown journalTopic "topic_bandit_movments"');
    expect(output).toContain('unknown resource "manna"');
  });

  it("rejects a non-boolean earlier-loop setting in a dialogue variant", () => {
    patchPack("src/content/story/bellhollow.json", (pack) => {
      const delivery = pack.dialogues.find((entry: { id: string }) => entry.id === "dlg_sema_delivery");
      delivery.loopVariants[0].condition.fromEarlierLoop = "true";
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("journalTopic fromEarlierLoop must be a boolean");
  });

  it("rejects duplicate and malformed Skill definitions", () => {
    patchPack("src/content/core.json", (pack) => {
      pack.skills.push({ ...pack.skills[0] });
      pack.skills.push({ id: "", name: "", description: 12 });
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("duplicate id across packs: skills:swordsmanship");
    expect(output).toContain("id must be a non-empty string");
    expect(output).toContain("name must be a non-blank string");
    expect(output).toContain("description must be a non-blank string");
  });

  it("rejects unknown Skill references and invalid skillAtLeast thresholds", () => {
    patchPack("src/content/core.json", (pack) => {
      const gather = pack.actions.find((a: { id: string }) => a.id === "act_gather_wood");
      gather.visibleIf = [
        { type: "skillAtLeast", skillId: "missing_skill", competence: 1 },
        { type: "skillAtLeast", skillId: "swordsmanship", competence: 0 },
        { type: "skillAtLeast", skillId: "swordsmanship", competence: -1 },
        { type: "skillAtLeast", skillId: "swordsmanship", competence: "1" },
      ];
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown Skill "missing_skill"');
    expect(output).toContain("skillAtLeast competence must be a finite number greater than zero");
  });

  it("rejects a non-finite skillAtLeast threshold", () => {
    const file = join(sandbox, "src/content/core.json");
    const pack = JSON.parse(readFileSync(file, "utf8"));
    const gather = pack.actions.find((a: { id: string }) => a.id === "act_gather_wood");
    gather.visibleIf = [{ type: "skillAtLeast", skillId: "swordsmanship", competence: 123456789 }];
    let raw = JSON.stringify(pack, null, 2);
    raw = raw.replace('"competence": 123456789', '"competence": 1e9999');
    writeFileSync(file, raw);
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("skillAtLeast competence must be a finite number greater than zero");
  });

  it("rejects malformed repository Skill relationships and unknown challenge profiles", () => {
    patchPack("src/content/core.json", (pack) => {
      const drill = pack.actions.find((a: { id: string }) => a.id === "act_train_swordplay");
      drill.methods[0].skillRelationship.skillId = "missing_skill";
      drill.methods[0].skillRelationship.performance = "speed";
      drill.methods[0].skillRelationship.practice.quality = 0;
      drill.methods[0].skillRelationship.practice.challengeProfileId = "missing_profile";
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown Skill "missing_skill"');
    expect(output).toContain('performance must be "time" or "none"');
    expect(output).toContain("quality must be a finite number greater than zero");
    expect(output).toContain('unknown Skill challenge profile "missing_profile"');
  });

  it.each(["", "   "])(
    "rejects blank challengeProfileId %j even when that profile key exists",
    (blankProfileId) => {
      patchPack("src/content/core.json", (pack) => {
        const drill = pack.actions.find((a: { id: string }) => a.id === "act_train_swordplay");
        drill.methods[0].skillRelationship.practice.challengeProfileId = blankProfileId;
      });
      patchPack("src/content/balance.json", (pack) => {
        Object.defineProperty(pack.skillLearning.challengeProfiles, blankProfileId, {
          value: { kind: "adaptive" },
          enumerable: true,
          configurable: true,
          writable: true,
        });
      });

      const { status, output } = validate();
      expect(status).toBe(1);
      expect(output).toContain("Skill practice needs non-empty challengeProfileId");
    },
  );

  it("rejects invalid per-Skill learning balance and challenge thresholds", () => {
    patchPack("src/content/balance.json", (pack) => {
      const sword = pack.skillLearning.skills.swordsmanship;
      sword.baseRatePerEffectiveHour = 0;
      sword.plateauSnap = -1;
      sword.selfTaughtCeiling = 101;
      pack.skillLearning.challengeProfiles.fixed_west_sentry.fullRelevanceAtOrBelow = -1;
      pack.skillLearning.challengeProfiles.fixed_west_sentry.zeroRelevanceAtOrAbove = -2;
      pack.skillLearning.challengeProfiles.fixed_west_sentry.masteryGroupId = "missing_group";
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("baseRatePerEffectiveHour");
    expect(output).toContain("plateauSnap");
    expect(output).toContain("selfTaughtCeiling");
    expect(output).toContain("fullRelevanceAtOrBelow");
    expect(output).toContain("zeroRelevanceAtOrAbove");
    expect(output).toContain("missing_group");
  });

  it("matches editable validation for Skill-learning bounds and Skill-key ownership", () => {
    patchPack("src/content/balance.json", (pack) => {
      pack.skillLearning.competenceMax = 101;
      pack.skillLearning.performanceMaxSpeed = 0.5;
      pack.skillLearning.combinedProgressionMaxSpeed = 0.5;
      pack.skillLearning.skills.swordsmanship.plateauSnap = 102;
      pack.skillLearning.skills.missing_skill = {
        selfTaughtCeiling: 25,
        baseRatePerEffectiveHour: 3.5,
        plateauSnap: 0.05,
      };
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("competenceMax");
    expect(output).toContain("performanceMaxSpeed");
    expect(output).toContain("combinedProgressionMaxSpeed");
    expect(output).toContain("plateauSnap");
    expect(output).toContain("missing_skill");
  });

  it("rejects a Skill definition with no per-Skill learning tuning", () => {
    patchPack("src/content/balance.json", (pack) => {
      delete pack.skillLearning.skills.swordsmanship;
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("missing skillLearning.skills.swordsmanship tuning");
  });

  it.each(["toString", "constructor", "__proto__"])(
    "rejects prototype-colliding unknown references and tuning key %s",
    (prototypeId) => {
      patchPack("src/content/core.json", (pack) => {
        const drill = pack.actions.find((a: { id: string }) => a.id === "act_train_swordplay");
        drill.visibleIf = [{ type: "skillAtLeast", skillId: prototypeId, competence: 1 }];
        drill.methods[0].skillRelationship.skillId = prototypeId;
        drill.methods[0].skillRelationship.practice.challengeProfileId = prototypeId;
      });
      patchPack("src/content/balance.json", (pack) => {
        Object.defineProperty(pack.skillLearning.skills, prototypeId, {
          value: {
            selfTaughtCeiling: 25,
            baseRatePerEffectiveHour: 3.5,
            plateauSnap: 0.05,
          },
          enumerable: true,
          configurable: true,
          writable: true,
        });
        pack.skillLearning.challengeProfiles.fixed_west_sentry.masteryGroupId = prototypeId;
      });

      const { status, output } = validate();
      expect(status).toBe(1);
      expect(output).toContain(`unknown Skill "${prototypeId}"`);
      expect(output).toContain(`unknown Skill challenge profile "${prototypeId}"`);
      expect(output).toContain(`skillLearning.skills.${prototypeId} references unknown Skill`);
      expect(output).toContain(`masteryGroupId "${prototypeId}" is not a mastery group`);
    },
  );
  it("rejects unknown Skill references in Slice 6 conditions and ceiling effects", () => {
    patchPack("src/content/story/bellhollow.json", (pack) => {
      const reveal = pack.storyEvents.find((event: { id: string }) =>
        event.id === "evt_serah_swordsmanship_source_revealed"
      );
      reveal.conditions = [
        { type: "skillKnown", skillId: "missing_skill" },
        { type: "skillAtCurrentCeiling", skillId: "missing_skill" },
        { type: "skillCeilingBelow", skillId: "missing_skill", value: 50 },
      ];
      const lesson = pack.storyEvents.find((event: { id: string }) =>
        event.id === "evt_serah_swordsmanship_lesson_complete"
      );
      lesson.effects = [
        { type: "raiseSkillCeilingAtLeast", skillId: "missing_skill", value: 50 },
      ];
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown Skill "missing_skill"');
  });

  it("rejects out-of-bounds Slice 6 ceiling condition and effect targets", () => {
    patchPack("src/content/story/bellhollow.json", (pack) => {
      const reveal = pack.storyEvents.find((event: { id: string }) =>
        event.id === "evt_serah_swordsmanship_source_revealed"
      );
      reveal.conditions = [
        { type: "skillCeilingBelow", skillId: "swordsmanship", value: 101 },
      ];
      const lesson = pack.storyEvents.find((event: { id: string }) =>
        event.id === "evt_serah_swordsmanship_lesson_complete"
      );
      lesson.effects = [
        { type: "raiseSkillCeilingAtLeast", skillId: "swordsmanship", value: 0 },
      ];
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("skillCeilingBelow value");
    expect(output).toContain("raiseSkillCeilingAtLeast value");
  });


  it("rejects malformed recognized condition payloads in Method discovery", () => {
    patchPack("src/content/story/hollow.json", (pack) => {
      const action = pack.actions.find((candidate: { id: string }) =>
        candidate.id === "act_fight_bandit_sentry"
      );
      const slip = action.methods.find((candidate: { id: string }) =>
        candidate.id === "method_slip_past"
      );
      slip.discoveredIf = [
        { type: "flag", flag: "", equals: { invalid: true } },
        { type: "loopFlag", equals: true },
        { type: "aptitudeAtLeast", school: "evocation" },
        { type: "aptitudeBelow", school: "evocation", level: -1 },
        { type: "journalTopic" },
        { type: "loopNumberAtLeast", loop: 0 },
        { type: "resourceAtLeast", resourceId: "", amount: "1" },
        { type: "journalTopicCountAtLeast", prefix: "", count: -1 },
        { type: "region" },
        { type: "skillAtLeast", skillId: "swordsmanship", competence: 0 },
        { type: "skillKnown" },
        { type: "skillCeilingBelow", skillId: "swordsmanship", value: 0 },
        { type: "skillAtCurrentCeiling" },
      ];
    });

    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("flag needs a non-empty flag");
    expect(output).toContain("flag needs a scalar equals value");
    expect(output).toContain("loopFlag needs a non-empty flag");
    expect(output).toContain("aptitudeAtLeast level");
    expect(output).toContain("aptitudeBelow level");
    expect(output).toContain("journalTopic needs a non-empty topicId");
    expect(output).toContain("loopNumberAtLeast loop");
    expect(output).toContain("resourceAtLeast needs a non-empty resourceId");
    expect(output).toContain("resourceAtLeast amount");
    expect(output).toContain("journalTopicCountAtLeast needs a non-empty prefix");
    expect(output).toContain("journalTopicCountAtLeast count");
    expect(output).toContain("region needs a non-empty regionId");
    expect(output).toContain("skillAtLeast competence");
    expect(output).toContain("skillKnown needs non-empty skillId");
    expect(output).toContain("skillCeilingBelow value");
    expect(output).toContain("skillAtCurrentCeiling needs non-empty skillId");
  });

  it("rejects an explicit non-array discoveredIf without crashing static validation", () => {
    patchPack("src/content/story/hollow.json", (pack) => {
      const action = pack.actions.find((candidate: { id: string }) =>
        candidate.id === "act_fight_bandit_sentry"
      );
      const slip = action.methods.find((candidate: { id: string }) =>
        candidate.id === "method_slip_past"
      );
      slip.discoveredIf = {
        type: "journalTopic",
        topicId: "poi_hollow_west_watch",
      };
    });

    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain(
      "discoveredIf must be a non-empty condition array; omit it for legacy behavior",
    );
  });

  it("rejects malformed and dangling Method discovery predicates", () => {
    patchPack("src/content/story/hollow.json", (pack) => {
      const action = pack.actions.find((candidate: { id: string }) =>
        candidate.id === "act_fight_bandit_sentry"
      );
      const slip = action.methods.find((candidate: { id: string }) =>
        candidate.id === "method_slip_past"
      );
      slip.discoveredIf = [];
    });
    let result = validate();
    expect(result.status).toBe(1);
    expect(result.output).toContain("discoveredIf must be a non-empty condition array");

    patchPack("src/content/story/hollow.json", (pack) => {
      const action = pack.actions.find((candidate: { id: string }) =>
        candidate.id === "act_fight_bandit_sentry"
      );
      const slip = action.methods.find((candidate: { id: string }) =>
        candidate.id === "method_slip_past"
      );
      slip.discoveredIf = [{ type: "journalTopic", topicId: "poi_missing_watch" }];
    });
    result = validate();
    expect(result.status).toBe(1);
    expect(result.output).toContain('unknown journalTopic "poi_missing_watch"');
  });

  it("rejects undeclared persistent Method gates and duplicate Method ids", () => {
    patchPack("src/content/story/hollow.json", (pack) => {
      const action = pack.actions.find((candidate: { id: string }) =>
        candidate.id === "act_fight_bandit_sentry"
      );
      const slip = action.methods.find((candidate: { id: string }) =>
        candidate.id === "method_slip_past"
      );
      slip.requirements = [{ type: "flag", flag: "skill_shadowstep_knwon", equals: true }];
      action.methods[1].id = action.methods[0].id;
    });

    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown persistent flag "skill_shadowstep_knwon"');
    expect(output).toContain("duplicate method id");
  });

  it("rejects malformed Health danger, recovery and healthBelow authoring", () => {
    patchPack("src/content/story/hollow.json", (pack) => {
      const sentry = pack.actions.find((a: { id: string }) => a.id === "act_fight_bandit_sentry");
      const sword = sentry.methods.find((m: { id: string }) => m.id === "method_sword");
      sword.danger.healthDamagePerHour = 0;
      sword.danger.disclosure = "sometimes";

      const rest = pack.actions.find((a: { id: string }) => a.id === "act_rest_tend_self");
      rest.visibleIf = [{ type: "healthBelow", value: 101 }];
      rest.methods[0].grants = [{ type: "restoreHealth", amount: 0 }];
    });

    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("danger.healthDamagePerHour");
    expect(output).toContain("danger.disclosure");
    expect(output).toContain("healthBelow value");
    expect(output).toContain("restoreHealth amount");
  });


  it.each([
    ["null", null],
    ["array", []],
    ["number", 0],
    ["string", "invalid"],
  ])("rejects malformed top-level Survival balance: %s", (_kind, malformed) => {
    patchPack("src/content/balance.json", (pack) => {
      pack.survival = malformed;
    });

    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("survival must be a non-null object");
  });

  it("rejects Slice 9 Survival balance drift and incomplete exertion tables", () => {
    patchPack("src/content/balance.json", (pack) => {
      pack.survival.hydration.baseDrainPerHour = 3.1;
      pack.survival.satiety.autoUseThreshold = 36;
      pack.survival.exertionMultipliers.Heavy.hydration = 1.61;
      delete pack.survival.exertionMultipliers.Extreme;
    });

    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("survival.hydration.baseDrainPerHour");
    expect(output).toContain("survival.satiety.autoUseThreshold");
    expect(output).toContain("survival.exertionMultipliers.Heavy.hydration");
    expect(output).toContain("define exactly None, Light, Moderate, Heavy and Extreme");
  });

  it("rejects negative and fractional routine Survival priorities", () => {
    patchPack("src/content/core.json", (pack) => {
      const water = pack.resources.find((resource: { id: string }) => resource.id === "water_portion");
      water.survival.routinePriority = -1;
    });
    let result = validate();
    expect(result.status).toBe(1);
    expect(result.output).toContain("non-negative integer routinePriority");

    patchPack("src/content/core.json", (pack) => {
      const water = pack.resources.find((resource: { id: string }) => resource.id === "water_portion");
      water.survival.routinePriority = 1.5;
    });
    result = validate();
    expect(result.status).toBe(1);
    expect(result.output).toContain("non-negative integer routinePriority");
  });

  it("rejects malformed Survival resource metadata and needAbove authoring", () => {
    patchPack("src/content/core.json", (pack) => {
      const water = pack.resources.find((resource: { id: string }) => resource.id === "water_portion");
      water.survival.restoreAmount = 0;
      water.survival.usePolicy = "sometimes";
      water.survival.routinePriority = "first";
    });
    patchPack("src/content/story/hollow.json", (pack) => {
      const rest = pack.actions.find((action: { id: string }) => action.id === "act_rest_tend_self");
      rest.methods[0].requirements = [
        { type: "needAbove", need: "sleep", value: -1 },
      ];
    });

    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("survival.restoreAmount");
    expect(output).toContain("survival.usePolicy");
    expect(output).toContain('needAbove need must be "hydration" or "satiety"');
    expect(output).toContain("needAbove value must be finite and within 0..100");
  });

  it("rejects malformed TravelEdge baseTimeOverride shape and values", () => {
    patchPack("src/content/core.json", (pack) => {
      const hollow = pack.regions.find((region: { id: string }) => region.id === "amulet_hollow");
      const bell = hollow.travelEdges.find((candidate: { toRegionId: string }) => candidate.toRegionId === "village_bellhollow");
      bell.baseTimeOverride.conditions = [];
      bell.baseTimeOverride.baseTimeCostSec = 0;
      bell.baseTimeOverride.activeLabel = " ";
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("conditions must be a non-empty array");
    expect(output).toContain("baseTimeCostSec must be finite and greater than zero");
    expect(output).toContain("activeLabel must be a non-blank string");
  });

  it("applies normal Condition reference validation inside TravelEdge baseTimeOverride", () => {
    patchPack("src/content/core.json", (pack) => {
      const hollow = pack.regions.find((region: { id: string }) => region.id === "amulet_hollow");
      const bell = hollow.travelEdges.find((candidate: { toRegionId: string }) => candidate.toRegionId === "village_bellhollow");
      bell.baseTimeOverride.conditions = [
        { type: "journalTopic", topicId: "poi_missing_shortcut" },
      ];
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown journalTopic "poi_missing_shortcut"');
  });


  it("rejects drift in the canonical Slice 11 physical deadlines", () => {
    patchPack("src/content/story/tower.json", (pack) => {
      pack.catastropheProfiles.find((p: { id: string }) => p.id === "catastrophe_uncorrected").absoluteDeadlineSec = 172801;
      pack.catastropheProfiles.find((p: { id: string }) => p.id === "catastrophe_corrected").absoluteDeadlineSec = 431999;
      pack.storyEvents.find((e: { id: string }) => e.id === "evt_terminal_coupling_deadline").trigger.sec = 129601;
      pack.storyEvents.find((e: { id: string }) => e.id === "evt_old_catastrophe_window_passed").trigger.sec = 172799;
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("catastrophe_uncorrected");
    expect(output).toContain("catastrophe_corrected");
    expect(output).toContain("129600");
    expect(output).toContain("172800");
  });

  it("rejects duplicate DeadlineKnowledge ranks", () => {
    patchPack("src/content/story/tower.json", (pack) => {
      const deadline = pack.deadlineKnowledge.find((d: { id: string }) => d.id === "deadline_terminal_coupling");
      deadline.stages[1].rank = deadline.stages[0].rank;
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("stage rank");
    expect(output).toContain("unique");
  });

  it("validates interruptActiveTask Method references", () => {
    patchPack("src/content/story/tower.json", (pack) => {
      const deadline = pack.storyEvents.find((e: { id: string }) => e.id === "evt_terminal_coupling_deadline");
      const interrupt = deadline.effects.find((e: { type: string }) => e.type === "interruptActiveTask");
      interrupt.methodIds = ["m_typo"];
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown Method "m_typo"');
  });

  it("rejects evidence-prefix count gates for the technical proof", () => {
    patchPack("src/content/story/tower.json", (pack) => {
      const proof = pack.actions.find((a: { id: string }) => a.id === "act_fuse_the_proof");
      proof.visibleIf = [{ type: "journalTopicCountAtLeast", prefix: "evidence_", count: 4 }];
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("evidence_");
    expect(output).toContain("count gate");
  });

  it("rejects rescue transitions that end the loop or set legacy campaignComplete", () => {
    patchPack("src/content/story/tower.json", (pack) => {
      const rescue = pack.storyEvents.find((e: { id: string }) => e.id === "evt_ending_argue");
      rescue.effects.push(
        { type: "setFlag", flag: "campaignComplete", value: true },
        { type: "endLoop", cause: "objective_complete", headline: "Done" },
      );
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("successful rescue cannot set legacy campaignComplete");
    expect(output).toContain("successful rescue cannot end the loop");
  });


  it("rejects setLoopFlag writes to registered loop-state-machine IDs", () => {
    patchPack("src/content/story/tower.json", (pack) => {
      const rescue = pack.storyEvents.find((e: { id: string }) => e.id === "evt_ending_argue");
      rescue.effects.push({ type: "setLoopFlag", flag: "terminal_coupling", value: "prevented" });

      const plead = pack.actions
        .find((a: { id: string }) => a.id === "act_confront_wizard")
        .methods.find((m: { id: string }) => m.id === "m_plead");
      plead.grants ??= [];
      plead.grants.push({ type: "setLoopFlag", flag: "terminal_coupling", value: "prevented" });
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('setLoopFlag cannot write loop state machine "terminal_coupling"');
  });

  it("validates DeadlineKnowledge optional fields and forbids exact-stage authored text", () => {
    patchPack("src/content/story/tower.json", (pack) => {
      const deadline = pack.deadlineKnowledge.find(
        (d: { id: string }) => d.id === "deadline_terminal_coupling",
      );
      deadline.historicalWhenInactive = "false";
      deadline.exactPrefix = 42;
      deadline.stages.find((stage: { precision: string }) => stage.precision === "exact").text = "129600";
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("historicalWhenInactive must be boolean");
    expect(output).toContain("exactPrefix must be a string");
    expect(output).toContain("exact stage cannot author text");
  });

  it("rejects an actionCancelled trigger that references an unknown action", () => {
    patchPack("src/content/story/hollow.json", (pack) => {
      const disengaged = pack.storyEvents.find((event: { id: string }) => event.id === "evt_sentry_disengaged");
      disengaged.trigger.actionId = "missing_action";
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown action "missing_action"');
  });

  it("rejects a travelStarted trigger that references an unknown origin region", () => {
    patchPack("src/content/story/hollow.json", (pack) => {
      const intercept = pack.storyEvents.find((event: { id: string }) => event.id === "evt_sentry_exit_intercept");
      intercept.trigger.fromRegionId = "missing_region";
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown region "missing_region"');
  });

  it("accepts a generic zero-second inLoopBoundary", () => {
    patchPack("src/content/story/tower.json", (pack) => {
      pack.storyEvents.push({
        id: "__loop_start_boundary",
        trigger: { type: "inLoopBoundary", sec: 0 },
        effects: [{ type: "log", text: "Loop-start boundary probe." }],
      });
    });
    const { status, output } = validate();
    expect(output).toContain("Content valid");
    expect(status).toBe(0);
  });


  it("validates event priorities and locks the corrected-catastrophe 300/200/100 chain", () => {
    patchPack("src/content/story/tower.json", (pack) => {
      pack.storyEvents.find((e: { id: string }) => e.id === "evt_act1_complete").priority = 400;
      pack.storyEvents.find((e: { id: string }) => e.id === "evt_terminal_coupling_deadline").priority = "high";
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("evt_act1_complete");
    expect(output).toContain("priority 100");
    expect(output).toContain("priority must be finite");
  });

  it("applies rescue safety validation to exploration milestone effects", () => {
    patchPack("src/content/core.json", (pack) => {
      const region = pack.regions.find((candidate: any) => candidate.exploration?.milestones?.length);
      const milestone = region.exploration.milestones[0];
      milestone.effects.push(
        { type: "transitionLoopState", machineId: "terminal_coupling", to: "prevented" },
        { type: "setFlag", flag: "campaignComplete", value: true },
        { type: "endLoop", cause: "objective_complete", headline: "Done" },
      );
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("successful rescue cannot set legacy campaignComplete");
    expect(output).toContain("successful rescue cannot end the loop");
  });

  it("rejects duplicate loop-state-machine transitions in repository content", () => {
    patchPack("src/content/story/tower.json", (pack) => {
      const machine = pack.loopStateMachines.find(
        (candidate: { id: string }) => candidate.id === "terminal_coupling",
      );
      machine.transitions.push({ ...machine.transitions[0] });
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("repeats transition");
  });


  it("rejects malformed StoryEvent IDs and corrected-event profile drift", () => {
    patchPack("src/content/story/tower.json", (pack) => {
      pack.storyEvents.find((event: { id: string }) => event.id === "evt_act1_complete").trigger.profileId =
        "catastrophe_uncorrected";
      pack.storyEvents.find((event: { id: string }) => event.id === "evt_old_catastrophe_window_passed").id =
        42;
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("id must be a non-blank string");
    expect(output).toContain("evt_act1_complete");
    expect(output).toContain("catastrophe_corrected");
  });

  it("locks the canonical terminal_coupling physical wiring", () => {
    patchPack("src/content/story/tower.json", (pack) => {
      const machine = pack.loopStateMachines.find(
        (candidate: { id: string }) => candidate.id === "terminal_coupling",
      );
      machine.initialState = "prevented";
      machine.catastropheProfileByState.prevented = "catastrophe_uncorrected";
      machine.transitions = [{ from: "unresolved", to: "prevented" }];
    });
    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain("initialState must remain unresolved");
    expect(output).toContain("profile mapping");
    expect(output).toContain("transitions must remain exactly");
  });

});

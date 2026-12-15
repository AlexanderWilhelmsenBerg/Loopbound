import {
  ACTION_CATEGORIES,
  ACTION_EXERTIONS,
  ACTION_PERSISTENCE_SEMANTICS,
  SKILL_RANKS,
  type ActionSemanticsDef,
  type ContentIndex,
} from "../model/content";

import { validMagicInstabilityDelta } from "../engine/magicInstability";

export const CONTENT_OVERRIDE_KEY = "loopbound-content-override-v1";

const actionCategories = new Set<string>(ACTION_CATEGORIES);
const actionExertions = new Set<string>(ACTION_EXERTIONS);
const actionPersistence = new Set<string>(ACTION_PERSISTENCE_SEMANTICS);

function hasOwn(record: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function validateSkillConditionReferences(
  node: unknown,
  skills: Record<string, unknown>,
  competenceMax: number,
  instructionCap: number,
  where = "Content"
): void {
  if (Array.isArray(node)) {
    node.forEach((child, index) =>
      validateSkillConditionReferences(child, skills, competenceMax, instructionCap, `${where}[${index}]`)
    );
    return;
  }
  if (!node || typeof node !== "object") return;
  const record = node as Record<string, unknown>;
  const skillReferenceTypes = new Set([
    "skillAtLeast",
    "skillKnown",
    "skillRankAtLeast",
    "skillRankBelow",
    "skillCeilingBelow",
    "skillCeilingAtLeast",
    "skillAtCurrentCeiling",
    "raiseSkillCeilingAtLeast",
  ]);
  if (skillReferenceTypes.has(String(record.type))) {
    if (typeof record.skillId !== "string" || record.skillId.trim().length === 0) {
      throw new Error(`${where} ${String(record.type)} needs a non-empty skillId.`);
    }
    if (!hasOwn(skills, record.skillId)) {
      throw new Error(`${where} references unknown Skill: ${record.skillId}`);
    }
  }
  if (record.type === "magicInstability") {
    if (!validMagicInstabilityDelta(record.delta)) {
      throw new Error(`${where} requires a non-zero integer magicInstability delta between -100 and 100.`);
    }
    if (record.deathHeadline !== undefined &&
      (typeof record.deathHeadline !== "string" || !record.deathHeadline.trim())) {
      throw new Error(`${where} magicInstability deathHeadline must be non-blank.`);
    }
  }
  if (record.type === "skillAtLeast") {
    if (
      typeof record.competence !== "number" ||
      !Number.isFinite(record.competence) ||
      record.competence <= 0
    ) {
      throw new Error(`${where} skillAtLeast competence must be a finite number greater than zero.`);
    }
  }
  if ((record.type === "skillRankAtLeast" || record.type === "skillRankBelow") && !SKILL_RANKS.some(rank => rank === record.rank)) {
    throw new Error(`${where} ${record.type} requires a defined Skill rank.`);
  }
  if (record.type === "skillCeilingBelow" || record.type === "skillCeilingAtLeast" || record.type === "raiseSkillCeilingAtLeast") {
    finiteNumber(record.value, `${where} ${String(record.type)} value`, {
      min: 0,
      max: record.type === "raiseSkillCeilingAtLeast" ? instructionCap : competenceMax,
      exclusiveMin: true,
    });
  }
  for (const [key, child] of Object.entries(record)) {
    validateSkillConditionReferences(child, skills, competenceMax, instructionCap, `${where}.${key}`);
  }
}

function validateSemantics(value: ActionSemanticsDef, where: string): void {
  if (value.category !== undefined && !actionCategories.has(value.category)) {
    throw new Error(`${where} has invalid category: ${String(value.category)}`);
  }
  if (value.exertion !== undefined && !actionExertions.has(value.exertion)) {
    throw new Error(`${where} has invalid exertion: ${String(value.exertion)}`);
  }
  if (value.persistence !== undefined) {
    if (!Array.isArray(value.persistence)) throw new Error(`${where} persistence must be an array.`);
    const seen = new Set<string>();
    for (const semantic of value.persistence) {
      if (!actionPersistence.has(semantic)) {
        throw new Error(`${where} has invalid persistence semantic: ${String(semantic)}`);
      }
      if (seen.has(semantic)) throw new Error(`${where} repeats persistence semantic: ${semantic}`);
      seen.add(semantic);
    }
  }
}

function finiteNumber(
  value: unknown,
  where: string,
  options: { min?: number; max?: number; exclusiveMin?: boolean } = {}
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${where} must be a finite number.`);
  }
  if (options.min !== undefined) {
    const invalid = options.exclusiveMin ? value <= options.min : value < options.min;
    if (invalid) throw new Error(`${where} must be ${options.exclusiveMin ? ">" : ">="} ${options.min}.`);
  }
  if (options.max !== undefined && value > options.max) {
    throw new Error(`${where} must be <= ${options.max}.`);
  }
  return value;
}

function requireExactNumber(value: unknown, expected: number, where: string): number {
  const actual = finiteNumber(value, where);
  if (actual !== expected) {
    throw new Error(`${where} must remain the Slice 9 value ${expected}.`);
  }
  return actual;
}

function validateSurvival(content: Partial<ContentIndex>): void {
  const survival = content.balance?.survival;
  if (!survival || typeof survival !== "object") {
    throw new Error("Missing balance.survival configuration.");
  }

  requireExactNumber(survival.needMax, 100, "balance.survival.needMax");

  const expectedNeeds = {
    hydration: {
      baseDrainPerHour: 3,
      autoUseThreshold: 40,
      zeroHealthDamagePerHour: 12,
    },
    satiety: {
      baseDrainPerHour: 2,
      autoUseThreshold: 35,
      zeroHealthDamagePerHour: 4,
    },
  } as const;

  for (const need of ["hydration", "satiety"] as const) {
    const cfg = survival[need];
    if (!cfg || typeof cfg !== "object") {
      throw new Error(`Missing balance.survival.${need} configuration.`);
    }
    requireExactNumber(
      cfg.baseDrainPerHour,
      expectedNeeds[need].baseDrainPerHour,
      `balance.survival.${need}.baseDrainPerHour`
    );
    requireExactNumber(
      cfg.autoUseThreshold,
      expectedNeeds[need].autoUseThreshold,
      `balance.survival.${need}.autoUseThreshold`
    );
    requireExactNumber(
      cfg.zeroHealthDamagePerHour,
      expectedNeeds[need].zeroHealthDamagePerHour,
      `balance.survival.${need}.zeroHealthDamagePerHour`
    );
  }

  const expectedMultipliers = {
    None: { hydration: 0.65, satiety: 0.75 },
    Light: { hydration: 1, satiety: 1 },
    Moderate: { hydration: 1.25, satiety: 1.15 },
    Heavy: { hydration: 1.6, satiety: 1.35 },
    Extreme: { hydration: 2.1, satiety: 1.6 },
  } as const;
  if (
    !survival.exertionMultipliers ||
    typeof survival.exertionMultipliers !== "object" ||
    Array.isArray(survival.exertionMultipliers)
  ) {
    throw new Error("balance.survival.exertionMultipliers must be an object.");
  }
  const multiplierKeys = Object.keys(survival.exertionMultipliers).sort();
  if (multiplierKeys.join("|") !== [...ACTION_EXERTIONS].sort().join("|")) {
    throw new Error("balance.survival.exertionMultipliers must define exactly the canonical exertion tiers.");
  }
  for (const exertion of ACTION_EXERTIONS) {
    const cfg = survival.exertionMultipliers[exertion];
    if (!cfg || typeof cfg !== "object") {
      throw new Error(`Missing Survival multiplier for ${exertion}.`);
    }
    requireExactNumber(
      cfg.hydration,
      expectedMultipliers[exertion].hydration,
      `balance.survival.exertionMultipliers.${exertion}.hydration`
    );
    requireExactNumber(
      cfg.satiety,
      expectedMultipliers[exertion].satiety,
      `balance.survival.exertionMultipliers.${exertion}.satiety`
    );
  }

  if (!content.resources || typeof content.resources !== "object" || Array.isArray(content.resources)) {
    throw new Error("Missing resources object.");
  }
  for (const [id, resource] of Object.entries(content.resources)) {
    if (!resource || typeof resource !== "object") {
      throw new Error(`Resource ${id} must be an object.`);
    }
    if (resource.id !== id) throw new Error(`Resource key/id mismatch: ${id}`);
    const metadata = resource.survival;
    if (metadata === undefined) continue;
    if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
      throw new Error(`Resource ${id} survival metadata must be an object.`);
    }
    if (metadata.need !== "hydration" && metadata.need !== "satiety") {
      throw new Error(`Resource ${id} survival.need must be hydration or satiety.`);
    }
    finiteNumber(metadata.restoreAmount, `Resource ${id} survival.restoreAmount`, {
      min: 0,
      max: 100,
      exclusiveMin: true,
    });
    if (metadata.usePolicy !== "routine" && metadata.usePolicy !== "protected") {
      throw new Error(`Resource ${id} survival.usePolicy must be routine or protected.`);
    }
    if (metadata.usePolicy === "routine") {
      const priority = metadata.routinePriority;
      if (
        typeof priority !== "number" ||
        !Number.isFinite(priority) ||
        !Number.isInteger(priority) ||
        priority < 0
      ) {
        throw new Error(`Resource ${id} survival.routinePriority must be a non-negative integer.`);
      }
    } else if (metadata.routinePriority !== undefined) {
      throw new Error(`Resource ${id} protected Survival supplies must omit routinePriority.`);
    }
  }
}

function validateSkillLearning(content: Partial<ContentIndex>): void {
  const learning = content.balance?.skillLearning;
  if (!learning || typeof learning !== "object") {
    throw new Error("Missing balance.skillLearning configuration.");
  }
  const competenceMax = finiteNumber(
    learning.competenceMax,
    "balance.skillLearning.competenceMax",
    { min: 0, max: 100, exclusiveMin: true }
  );
  if (learning.instructionCap !== undefined) {
    finiteNumber(learning.instructionCap, "balance.skillLearning.instructionCap", { min: 0, max: competenceMax, exclusiveMin: true });
  }
  finiteNumber(
    learning.performancePerCompetence,
    "balance.skillLearning.performancePerCompetence",
    { min: 0 }
  );
  finiteNumber(learning.performanceMaxSpeed, "balance.skillLearning.performanceMaxSpeed", {
    min: 1,
  });
  finiteNumber(
    learning.combinedProgressionMaxSpeed,
    "balance.skillLearning.combinedProgressionMaxSpeed",
    { min: 1 }
  );

  if (!learning.skills || typeof learning.skills !== "object" || Array.isArray(learning.skills)) {
    throw new Error("balance.skillLearning.skills must be an object keyed by Skill ID.");
  }
  const skills = content.skills ?? {};
  for (const [skillId, tuning] of Object.entries(learning.skills)) {
    const where = `balance.skillLearning.skills.${skillId}`;
    if (skillId.trim().length === 0 || !hasOwn(skills, skillId)) {
      throw new Error(`${where} references unknown Skill: ${skillId || "<blank>"}`);
    }
    if (!tuning || typeof tuning !== "object" || Array.isArray(tuning)) {
      throw new Error(`${where} must be an object.`);
    }
    finiteNumber(tuning.selfTaughtCeiling, `${where}.selfTaughtCeiling`, {
      min: 0,
      max: competenceMax,
      exclusiveMin: true,
    });
    finiteNumber(tuning.intermediateThreshold ?? 50, `${where}.intermediateThreshold`, {
      min: tuning.selfTaughtCeiling, max: Math.min(competenceMax, 50), exclusiveMin: true,
    });
    finiteNumber(tuning.baseRatePerEffectiveHour, `${where}.baseRatePerEffectiveHour`, {
      min: 0,
      exclusiveMin: true,
    });
    finiteNumber(tuning.plateauSnap, `${where}.plateauSnap`, {
      min: 0,
      max: competenceMax,
    });
  }
  for (const skillId of Object.keys(skills)) {
    if (!hasOwn(learning.skills, skillId)) {
      throw new Error(`Missing balance.skillLearning.skills.${skillId} tuning.`);
    }
  }

  if (
    !learning.challengeProfiles ||
    typeof learning.challengeProfiles !== "object" ||
    Array.isArray(learning.challengeProfiles)
  ) {
    throw new Error("balance.skillLearning.challengeProfiles must be an object.");
  }
  for (const [id, profile] of Object.entries(learning.challengeProfiles)) {
    if (!profile || typeof profile !== "object") {
      throw new Error(`Skill challenge profile ${id} must be an object.`);
    }
    if (profile.kind === "adaptive") continue;
    if (profile.kind !== "fixedCapability") {
      throw new Error(`Skill challenge profile ${id} has invalid kind.`);
    }
    const masteryGroups = content.balance?.mastery?.groups;
    if (
      typeof profile.masteryGroupId !== "string" ||
      !masteryGroups ||
      !hasOwn(masteryGroups, profile.masteryGroupId)
    ) {
      throw new Error(
        `Skill challenge profile ${id} references unknown mastery group: ${String(profile.masteryGroupId)}`
      );
    }
    const full = finiteNumber(
      profile.fullRelevanceAtOrBelow,
      `Skill challenge profile ${id} fullRelevanceAtOrBelow`,
      { min: 0 }
    );
    const zero = finiteNumber(
      profile.zeroRelevanceAtOrAbove,
      `Skill challenge profile ${id} zeroRelevanceAtOrAbove`,
      { min: 0 }
    );
    if (zero <= full) {
      throw new Error(
        `Skill challenge profile ${id} zeroRelevanceAtOrAbove must be greater than fullRelevanceAtOrBelow.`
      );
    }
    finiteNumber(profile.exactMasteryWeight, `Skill challenge profile ${id} exactMasteryWeight`, {
      min: 0,
    });
    finiteNumber(profile.broadMasteryWeight, `Skill challenge profile ${id} broadMasteryWeight`, {
      min: 0,
    });
  }
}

function validateMethodSkillRelationship(
  method: Record<string, unknown>,
  skills: Record<string, unknown>,
  challengeProfiles: Record<string, unknown>,
  where: string
): void {
  if (method.skillRelationship === undefined) return;
  if (
    !method.skillRelationship ||
    typeof method.skillRelationship !== "object" ||
    Array.isArray(method.skillRelationship)
  ) {
    throw new Error(`${where} skillRelationship must be an object.`);
  }
  const relationship = method.skillRelationship as Record<string, unknown>;
  if (typeof relationship.skillId !== "string" || !hasOwn(skills, relationship.skillId)) {
    throw new Error(
      `${where} skillRelationship references unknown Skill: ${String(relationship.skillId)}`
    );
  }
  if (relationship.performance !== "time" && relationship.performance !== "none") {
    throw new Error(`${where} skillRelationship performance must be "time" or "none".`);
  }
  if (relationship.doubleSpeedEvery !== undefined) {
    if (relationship.performance !== "time") throw new Error(`${where} doubleSpeedEvery requires time performance.`);
    finiteNumber(relationship.doubleSpeedEvery, `${where} skillRelationship doubleSpeedEvery`, { min: 0, exclusiveMin: true });
  }
  if (relationship.pursuitSecPerCompetence !== undefined) {
    if (relationship.performance !== "none") throw new Error(`${where} pursuit cannot also use time performance.`);
    finiteNumber(relationship.pursuitSecPerCompetence, `${where} pursuitSecPerCompetence`, { min: 0, exclusiveMin: true });
  }
  if (relationship.practice === undefined) return;
  if (
    !relationship.practice ||
    typeof relationship.practice !== "object" ||
    Array.isArray(relationship.practice)
  ) {
    throw new Error(`${where} skillRelationship practice must be an object.`);
  }
  const practice = relationship.practice as Record<string, unknown>;
  finiteNumber(practice.quality, `${where} skillRelationship practice quality`, {
    min: 0,
    exclusiveMin: true,
  });
  const challengeProfileId = practice.challengeProfileId;
  if (typeof challengeProfileId !== "string" || challengeProfileId.trim().length === 0) {
    throw new Error(`${where} skillRelationship practice needs non-empty challengeProfileId.`);
  }
  if (!hasOwn(challengeProfiles, challengeProfileId)) {
    throw new Error(`${where} references unknown Skill challenge profile: ${challengeProfileId}`);
  }
}


const conditionTypes = new Set([
  "flag",
  "loopFlag",
  "aptitudeAtLeast",
  "aptitudeBelow",
  "journalTopic",
  "loopNumberAtLeast",
  "resourceAtLeast",
  "skillAtLeast",
  "skillKnown",
  "skillRankAtLeast",
  "skillRankBelow",
  "skillCeilingBelow",
  "skillCeilingAtLeast",
  "skillAtCurrentCeiling",
  "healthBelow",
  "needAbove",
  "journalTopicCountAtLeast",
  "loopState",
  "loreKnown",
  "region",
]);

export function validateConditionList(
  value: unknown,
  content: Partial<ContentIndex>,
  where: string,
  requireNonEmpty = false,
  requireDeclaredPersistentFlags = true
): void {
  if (value === undefined) return;
  if (!Array.isArray(value)) throw new Error(`${where} must be an array.`);
  if (requireNonEmpty && value.length === 0) {
    throw new Error(`${where} must be a non-empty condition array; omit it for legacy behavior.`);
  }

  const flags = new Set(content.flagsDefined ?? []);
  for (const [index, condition] of value.entries()) {
    const at = `${where}[${index}]`;
    if (!condition || typeof condition !== "object" || Array.isArray(condition)) {
      throw new Error(`${at} must be a condition object.`);
    }
    const c = condition as Record<string, unknown>;
    const type = String(c.type ?? "");
    if (!conditionTypes.has(type)) throw new Error(`${at} has unknown condition type: ${type || "<blank>"}`);

    if (type === "flag" || type === "loopFlag") {
      if (typeof c.flag !== "string" || c.flag.trim().length === 0) {
        throw new Error(`${at} needs a non-empty flag.`);
      }
      if (type === "flag" && requireDeclaredPersistentFlags && !flags.has(c.flag)) {
        throw new Error(`${at} references undeclared persistent flag: ${c.flag}`);
      }
      if (typeof c.equals !== "boolean" && typeof c.equals !== "string" && typeof c.equals !== "number") {
        throw new Error(`${at} needs a scalar equals value.`);
      }
    }
    if (type === "journalTopic") {
      if (typeof c.topicId !== "string" || !content.journalTopics || !hasOwn(content.journalTopics, c.topicId)) {
        throw new Error(`${at} references unknown journalTopic: ${String(c.topicId)}`);
      }
      if (c.fromEarlierLoop !== undefined && typeof c.fromEarlierLoop !== "boolean") {
        throw new Error(`${at} journalTopic fromEarlierLoop must be a boolean.`);
      }
    }
    if (type === "loopState") {
      if (
        typeof c.machineId !== "string" ||
        !content.loopStateMachines ||
        !hasOwn(content.loopStateMachines, c.machineId)
      ) {
        throw new Error(`${at} references unknown loop state machine: ${String(c.machineId)}`);
      }
      const machine = content.loopStateMachines[c.machineId as string];
      if (typeof c.state !== "string" || !machine.states.includes(c.state)) {
        throw new Error(`${at} references unknown state "${String(c.state)}" on ${String(c.machineId)}`);
      }
    }
    if (type === "loreKnown") {
      if (
        typeof c.loreId !== "string" ||
        !content.loreFragments ||
        !hasOwn(content.loreFragments, c.loreId)
      ) {
        throw new Error(`${at} references unknown loreFragment: ${String(c.loreId)}`);
      }
    }
    if (type === "region") {
      if (typeof c.regionId !== "string" || !content.regions || !hasOwn(content.regions, c.regionId)) {
        throw new Error(`${at} references unknown region: ${String(c.regionId)}`);
      }
    }
    if (type === "resourceAtLeast") {
      if (typeof c.resourceId !== "string" || !content.resources || !hasOwn(content.resources, c.resourceId)) {
        throw new Error(`${at} references unknown resource: ${String(c.resourceId)}`);
      }
      finiteNumber(c.amount, `${at} amount`, { min: 0 });
    }
    if (type === "aptitudeAtLeast" || type === "aptitudeBelow") {
      if (typeof c.school !== "string" || !content.schools || !hasOwn(content.schools, c.school)) {
        throw new Error(`${at} references unknown school: ${String(c.school)}`);
      }
      finiteNumber(c.level, `${at} level`, { min: 0 });
    }
    if (type === "loopNumberAtLeast") {
      finiteNumber(c.loop, `${at} loop`, { min: 1 });
    }
    if (type === "journalTopicCountAtLeast") {
      if (typeof c.prefix !== "string" || c.prefix.length === 0) {
        throw new Error(`${at} needs a non-empty prefix.`);
      }
      if (c.prefix === "evidence_") {
        throw new Error(`${at} cannot use the evidence_ prefix as a technical proof gate.`);
      }
      finiteNumber(c.count, `${at} count`, { min: 0 });
    }
    if (
      type === "skillAtLeast" ||
      type === "skillKnown" ||
      type === "skillRankAtLeast" ||
      type === "skillRankBelow" ||
      type === "skillCeilingBelow" ||
      type === "skillCeilingAtLeast" ||
      type === "skillAtCurrentCeiling"
    ) {
      if (typeof c.skillId !== "string" || !content.skills || !hasOwn(content.skills, c.skillId)) {
        throw new Error(`${at} references unknown Skill: ${String(c.skillId)}`);
      }
    }
    if (type === "skillAtLeast") {
      finiteNumber(c.competence, `${at} competence`, { min: 0, exclusiveMin: true });
    }
    if ((type === "skillRankAtLeast" || type === "skillRankBelow") && !SKILL_RANKS.some(rank => rank === c.rank)) {
      throw new Error(`${at} ${type} requires a defined Skill rank.`);
    }
    if (type === "skillCeilingBelow" || type === "skillCeilingAtLeast") {
      finiteNumber(c.value, `${at} value`, {
        min: 0,
        max: content.balance?.skillLearning?.competenceMax,
        exclusiveMin: true,
      });
    }
    if (type === "healthBelow") {
      finiteNumber(c.value, `${at} healthBelow value`, { min: 0, max: 100 });
    }
    if (type === "needAbove") {
      if (c.need !== "hydration" && c.need !== "satiety") {
        throw new Error(`${at} needAbove need must be "hydration" or "satiety".`);
      }
      finiteNumber(c.value, `${at} needAbove value`, { min: 0, max: 100 });
    }
  }
}

function validateMethodHealthContract(method: Record<string, unknown>, where: string): void {
  if (method.danger !== undefined) {
    const danger = method.danger;
    if (!danger || typeof danger !== "object" || Array.isArray(danger)) {
      throw new Error(`${where} danger must be an object.`);
    }
    const d = danger as Record<string, unknown>;
    finiteNumber(d.healthDamagePerHour, `${where} danger.healthDamagePerHour`, {
      min: 0,
      exclusiveMin: true,
    });
    if (d.disclosure !== "known" && d.disclosure !== "onFirstLoss") {
      throw new Error(`${where} danger.disclosure must be "known" or "onFirstLoss".`);
    }
    if (
      d.deathHeadline !== undefined &&
      (typeof d.deathHeadline !== "string" || d.deathHeadline.trim().length === 0)
    ) {
      throw new Error(`${where} danger.deathHeadline must be a non-blank string when present.`);
    }
  }

  if (method.practice !== undefined) {
    const practice = method.practice;
    if (!practice || typeof practice !== "object" || Array.isArray(practice)) {
      throw new Error(`${where} practice must be an object.`);
    }
    const p = practice as Record<string, unknown>;
    if (typeof p.repId !== "string" || p.repId.trim().length === 0) {
      throw new Error(`${where} practice.repId must be a non-empty string.`);
    }
    finiteNumber(p.repsPerLoopSec, `${where} practice.repsPerLoopSec`, {
      min: 0,
      exclusiveMin: true,
    });
    if (Object.prototype.hasOwnProperty.call(p, "failure")) {
      throw new Error(`${where} practice.failure is obsolete; author Method danger instead.`);
    }
  }

  if (method.grants !== undefined) {
    if (!Array.isArray(method.grants)) throw new Error(`${where} grants must be an array.`);
    let instabilityDeclarations = 0;
    for (const [index, raw] of method.grants.entries()) {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
      const grant = raw as Record<string, unknown>;
      if (grant.type === "magicInstability" && (++instabilityDeclarations > 1 || !validMagicInstabilityDelta(grant.delta))) {
        throw new Error(`${where} requires a single, non-zero integer magicInstability delta between -100 and 100.`);
      }
      if (grant.type === "restoreHealth") {
        finiteNumber(grant.amount, `${where} grants[${index}] restoreHealth amount`, {
          min: 0,
          exclusiveMin: true,
        });
      }
    }
  }

}

function validateMethodConditionContract(
  method: Record<string, unknown>,
  content: Partial<ContentIndex>,
  where: string
): void {
  validateConditionList(method.requirements, content, `${where} requirements`);
  if (Array.isArray(method.requirements)) {
    for (const condition of method.requirements) {
      if (condition.unmetHint !== undefined && (typeof condition.unmetHint !== "string" || !condition.unmetHint.trim())) {
        throw new Error(`${where} unmetHint must be a non-blank string.`);
      }
    }
  }
  if (method.danger && typeof method.danger === "object") {
    const danger = method.danger as Record<string, unknown>;
    validateConditionList(danger.knownIf, content, `${where} danger.knownIf`, true);
    if (danger.deathJournalTopicId !== undefined &&
        (typeof danger.deathJournalTopicId !== "string" || !content.journalTopics ||
          !hasOwn(content.journalTopics, danger.deathJournalTopicId))) {
      throw new Error(`${where} danger references an unknown death journal topic.`);
    }
    if (danger.knownWarning !== undefined && (typeof danger.knownWarning !== "string" || !danger.knownWarning.trim())) throw new Error(`${where} danger.knownWarning must be non-blank.`);
  }
  if (method.completionDeadlineKnowledgeId !== undefined) {
    if (
      typeof method.completionDeadlineKnowledgeId !== "string" ||
      !content.deadlineKnowledge ||
      !content.deadlineKnowledge[method.completionDeadlineKnowledgeId]
    ) {
      throw new Error(`${where} references unknown completion Deadline Knowledge: ${String(method.completionDeadlineKnowledgeId)}`);
    }
  }
  if (method.discoveredIf !== undefined) {
    validateConditionList(method.discoveredIf, content, `${where} discoveredIf`, true);
  }

  if (!Array.isArray(method.discoveredIf) || !Array.isArray(method.requirements)) return;
  const discovery = new Map<string, unknown>();
  for (const raw of method.discoveredIf) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const c = raw as Record<string, unknown>;
    if ((c.type === "flag" || c.type === "loopFlag") && typeof c.flag === "string") {
      discovery.set(`${c.type}:${c.flag}`, c.equals);
    }
  }
  for (const raw of method.requirements) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const c = raw as Record<string, unknown>;
    if ((c.type === "flag" || c.type === "loopFlag") && typeof c.flag === "string") {
      const key = `${c.type}:${c.flag}`;
      if (discovery.has(key) && discovery.get(key) !== c.equals) {
        throw new Error(`${where} contradicts discovery and availability for ${c.flag}.`);
      }
    }
  }
}

const evidenceKinds = new Set(["theory", "observed", "contradiction"]);

function validateDeadlineArchitecture(content: Partial<ContentIndex>): void {
  if (!content.loopStateMachines || typeof content.loopStateMachines !== "object" || Array.isArray(content.loopStateMachines)) {
    throw new Error("Missing loopStateMachines object.");
  }
  if (!content.catastropheProfiles || typeof content.catastropheProfiles !== "object" || Array.isArray(content.catastropheProfiles)) {
    throw new Error("Missing catastropheProfiles object.");
  }
  if (!content.deadlineKnowledge || typeof content.deadlineKnowledge !== "object" || Array.isArray(content.deadlineKnowledge)) {
    throw new Error("Missing deadlineKnowledge object.");
  }

  const controllingMachines: string[] = [];
  for (const [id, raw] of Object.entries(content.loopStateMachines)) {
    if (!raw || raw.id !== id) throw new Error(`Loop state machine key/id mismatch: ${id}`);
    if (!Array.isArray(raw.states) || raw.states.length === 0 || new Set(raw.states).size !== raw.states.length) {
      throw new Error(`Loop state machine ${id} needs unique non-empty states.`);
    }
    if (!raw.states.every((state) => typeof state === "string" && state.trim().length > 0)) {
      throw new Error(`Loop state machine ${id} states must be non-empty strings.`);
    }
    if (!raw.states.includes(raw.initialState)) {
      throw new Error(`Loop state machine ${id} initialState is not declared.`);
    }
    if (!Array.isArray(raw.transitions)) {
      throw new Error(`Loop state machine ${id} transitions must be an array.`);
    }
    const edges = new Set<string>();
    for (const [index, edge] of raw.transitions.entries()) {
      if (!edge || !raw.states.includes(edge.from) || !raw.states.includes(edge.to) || edge.from === edge.to) {
        throw new Error(`Loop state machine ${id} transition[${index}] must reference two distinct declared states.`);
      }
      const key = `${edge.from}->${edge.to}`;
      if (edges.has(key)) throw new Error(`Loop state machine ${id} repeats transition ${key}.`);
      edges.add(key);
    }
    if (raw.catastropheProfileByState !== undefined) {
      controllingMachines.push(id);
      const mapping = raw.catastropheProfileByState;
      if (!mapping || typeof mapping !== "object" || Array.isArray(mapping)) {
        throw new Error(`Loop state machine ${id} catastropheProfileByState must be an object.`);
      }
      for (const state of raw.states) {
        const profileId = mapping[state];
        if (typeof profileId !== "string" || !content.catastropheProfiles[profileId]) {
          throw new Error(`Loop state machine ${id} state ${state} references unknown catastrophe profile: ${String(profileId)}`);
        }
      }
    }
  }
  if (controllingMachines.length > 1) {
    throw new Error(`Only one loop state machine may control the catastrophe profile; found ${controllingMachines.join(", ")}.`);
  }

  const terminalCoupling = content.loopStateMachines["terminal_coupling"];
  if (!terminalCoupling) {
    throw new Error("terminal_coupling loop state machine is required.");
  }
  const terminalStates = new Set(terminalCoupling.states);
  if (
    terminalCoupling.states.length !== 3 ||
    !["unresolved", "prevented", "coupled"].every((state) => terminalStates.has(state))
  ) {
    throw new Error("terminal_coupling states must remain exactly unresolved, prevented, coupled.");
  }
  if (terminalCoupling.initialState !== "unresolved") {
    throw new Error("terminal_coupling initialState must remain unresolved.");
  }
  const terminalEdges = new Set(
    terminalCoupling.transitions.map((edge) => `${edge.from}->${edge.to}`)
  );
  if (
    terminalCoupling.transitions.length !== 2 ||
    !terminalEdges.has("unresolved->prevented") ||
    !terminalEdges.has("unresolved->coupled")
  ) {
    throw new Error(
      "terminal_coupling transitions must remain exactly unresolved->prevented and unresolved->coupled."
    );
  }
  const terminalProfiles = terminalCoupling.catastropheProfileByState;
  if (
    terminalProfiles?.unresolved !== "catastrophe_uncorrected" ||
    terminalProfiles?.prevented !== "catastrophe_corrected" ||
    terminalProfiles?.coupled !== "catastrophe_uncorrected"
  ) {
    throw new Error(
      "terminal_coupling catastrophe profile mapping must remain unresolved/coupled -> catastrophe_uncorrected and prevented -> catastrophe_corrected."
    );
  }

  for (const [id, profile] of Object.entries(content.catastropheProfiles)) {
    if (!profile || profile.id !== id) throw new Error(`Catastrophe profile key/id mismatch: ${id}`);
    finiteNumber(profile.absoluteDeadlineSec, `Catastrophe profile ${id} absoluteDeadlineSec`, {
      min: 0,
      exclusiveMin: true,
    });
    if (typeof profile.expiryHeadline !== "string" || profile.expiryHeadline.trim().length === 0) {
      throw new Error(`Catastrophe profile ${id} needs a non-blank expiryHeadline.`);
    }
  }

  const uncorrected = content.catastropheProfiles["catastrophe_uncorrected"];
  const corrected = content.catastropheProfiles["catastrophe_corrected"];
  if (!uncorrected || uncorrected.absoluteDeadlineSec !== 172800) {
    throw new Error("catastrophe_uncorrected must remain exactly 172800 seconds from loop start.");
  }
  if (!corrected || corrected.absoluteDeadlineSec !== 432000) {
    throw new Error("catastrophe_corrected must remain exactly 432000 seconds from loop start.");
  }
  if (content.balance?.doomClockTotalSec !== 172800) {
    throw new Error("balance.doomClockTotalSec must remain aligned with catastrophe_uncorrected at 172800 seconds.");
  }

  const eventIds = new Set((content.storyEvents ?? []).map((event) => event.id));
  for (const [id, def] of Object.entries(content.deadlineKnowledge)) {
    if (!def || def.id !== id) throw new Error(`Deadline Knowledge key/id mismatch: ${id}`);
    if (def.target?.type === "catastropheProfile") {
      if (!content.catastropheProfiles[def.target.profileId]) {
        throw new Error(`Deadline Knowledge ${id} references unknown catastrophe profile: ${String(def.target.profileId)}`);
      }
    } else if (def.target?.type === "boundaryEvent") {
      const target = def.target;
      const event = (content.storyEvents ?? []).find((candidate) => candidate.id === target.eventId);
      if (!eventIds.has(target.eventId) || event?.trigger.type !== "inLoopBoundary") {
        throw new Error(`Deadline Knowledge ${id} must reference an inLoopBoundary event.`);
      }
    } else {
      throw new Error(`Deadline Knowledge ${id} has an invalid target.`);
    }
    validateConditionList(def.appliesWhen, content, `Deadline Knowledge ${id} appliesWhen`, false, false);
    validateConditionList(def.unobservedWhen, content, `Deadline Knowledge ${id} unobservedWhen`, false, false);
    if (
      def.historicalWhenInactive !== undefined &&
      typeof def.historicalWhenInactive !== "boolean"
    ) {
      throw new Error(`Deadline Knowledge ${id} historicalWhenInactive must be boolean when present.`);
    }
    if (def.exactPrefix !== undefined && typeof def.exactPrefix !== "string") {
      throw new Error(`Deadline Knowledge ${id} exactPrefix must be a string when present.`);
    }
    if (!Array.isArray(def.stages) || def.stages.length === 0) {
      throw new Error(`Deadline Knowledge ${id} needs at least one stage.`);
    }
    const stageIds = new Set<string>();
    const stageRanks = new Set<number>();
    for (const [index, stage] of def.stages.entries()) {
      const where = `Deadline Knowledge ${id} stage[${index}]`;
      if (typeof stage.id !== "string" || stage.id.trim().length === 0 || stageIds.has(stage.id)) {
        throw new Error(`${where} needs a unique non-empty id.`);
      }
      stageIds.add(stage.id);
      const rank = finiteNumber(stage.rank, `${where} rank`);
      if (stageRanks.has(rank)) {
        throw new Error(`Deadline Knowledge ${id} repeats stage rank: ${rank}.`);
      }
      stageRanks.add(rank);
      if (stage.precision !== "approximate" && stage.precision !== "exact") {
        throw new Error(`${where} precision must be approximate or exact.`);
      }
      validateConditionList(stage.conditions, content, `${where} conditions`, true, false);
      if (
        stage.precision === "approximate" &&
        (typeof stage.text !== "string" || stage.text.trim().length === 0)
      ) {
        throw new Error(`${where} approximate stages need authored text.`);
      }
      if (stage.precision === "exact" && stage.text !== undefined) {
        throw new Error(`${where} exact stages cannot author text; the exact target is engine-derived.`);
      }
    }
  }

  for (const [id, topic] of Object.entries(content.journalTopics ?? {})) {
    if (topic.evidenceKind !== undefined && !evidenceKinds.has(topic.evidenceKind)) {
      throw new Error(`Journal topic ${id} has invalid evidenceKind: ${String(topic.evidenceKind)}`);
    }
  }
}

function validateReservedLoopStateWrites(
  effects: readonly unknown[] | undefined,
  content: Partial<ContentIndex>,
  where: string
): void {
  for (const raw of effects ?? []) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const effect = raw as Record<string, unknown>;
    if (
      effect.type === "setLoopFlag" &&
      typeof effect.flag === "string" &&
      content.loopStateMachines &&
      hasOwn(content.loopStateMachines, effect.flag)
    ) {
      throw new Error(
        `${where} cannot write loop state machine "${effect.flag}" with setLoopFlag; use transitionLoopState.`
      );
    }
    if (effect.type === "scheduleBoundary") {
      if (typeof effect.boundaryId !== "string" || effect.boundaryId.trim().length === 0) {
        throw new Error(`${where} scheduleBoundary boundaryId must be non-empty.`);
      }
      if (typeof effect.delaySec !== "number" || !Number.isFinite(effect.delaySec) || effect.delaySec < 0) {
        throw new Error(`${where} scheduleBoundary delaySec must be finite and non-negative.`);
      }
      const knownBoundary = (content.storyEvents ?? []).some(
        (event) => event.trigger?.type === "scheduledBoundary" && event.trigger.boundaryId === effect.boundaryId
      );
      if (!knownBoundary) {
        throw new Error(`${where} scheduleBoundary references unknown boundary: ${effect.boundaryId}`);
      }
    }
    if (effect.type === "forceAction") {
      if (effect.autoStart !== undefined && typeof effect.autoStart !== "boolean") throw new Error(`${where} forceAction autoStart must be boolean.`);
      if (
        typeof effect.actionId !== "string" ||
        !content.actions ||
        !hasOwn(content.actions, effect.actionId)
      ) {
        throw new Error(`${where} forceAction references unknown action: ${String(effect.actionId)}`);
      }
      if (effect.unavailableEndLoop !== undefined) {
        const fallback = effect.unavailableEndLoop;
        if (!fallback || typeof fallback !== "object" || Array.isArray(fallback)) {
          throw new Error(`${where} forceAction unavailableEndLoop must be an object when present.`);
        }
        const record = fallback as Record<string, unknown>;
        if (
          record.cause !== "death" &&
          record.cause !== "voluntary_reset" &&
          record.cause !== "objective_complete" &&
          record.cause !== "doom_clock_expired"
        ) {
          throw new Error(`${where} forceAction unavailableEndLoop has invalid cause.`);
        }
        if (typeof record.headline !== "string" || record.headline.trim().length === 0) {
          throw new Error(`${where} forceAction unavailableEndLoop headline must be non-blank.`);
        }
      }
    }
  }
}

function validateRescueEffectContract(
  effects: readonly unknown[] | undefined,
  where: string
): void {
  const records = (effects ?? []) as Record<string, unknown>[];
  const preventsCoupling = records.some(
    (effect) =>
      effect?.type === "transitionLoopState" &&
      effect.machineId === "terminal_coupling" &&
      effect.to === "prevented"
  );
  if (!preventsCoupling) return;
  if (records.some((effect) => effect?.type === "endLoop")) {
    throw new Error(`${where} successful rescue cannot end the loop.`);
  }
  if (
    records.some(
      (effect) =>
        effect?.type === "setFlag" &&
        effect.flag === "campaignComplete" &&
        effect.value === true
    )
  ) {
    throw new Error(`${where} successful rescue cannot set legacy campaignComplete.`);
  }
}

function validateStoryEventArchitecture(content: Partial<ContentIndex>): void {
  const actionIds = new Set(Object.keys(content.actions ?? {}));
  const allMethodIds = new Set(
    Object.values(content.actions ?? {}).flatMap(
      (action) => action?.methods?.map((method) => method.id) ?? []
    )
  );
  const profileIds = new Set(Object.keys(content.catastropheProfiles ?? {}));
  const correctedExpiryPriorities: Record<string, number> = {
    evt_catastrophe_corrected_observed: 300,
    evt_vane_acceleration_proven: 200,
    evt_act1_complete: 100,
  };
  const correctedExpiryIds = new Set(Object.keys(correctedExpiryPriorities));
  for (const event of content.storyEvents ?? []) {
    if (typeof event.id !== "string" || event.id.trim().length === 0) {
      throw new Error("StoryEvent id must be a non-blank string.");
    }
    if (event.hideActivity !== undefined && typeof event.hideActivity !== "boolean") {
      throw new Error(`StoryEvent ${event.id} hideActivity must be boolean when present.`);
    }
    if (event.priority !== undefined) {
      finiteNumber(event.priority, `StoryEvent ${event.id} priority`);
    }
    const requiredPriority = correctedExpiryPriorities[event.id];
    if (requiredPriority !== undefined && event.priority !== requiredPriority) {
      throw new Error(
        `StoryEvent ${event.id} must retain corrected-catastrophe priority ${requiredPriority}.`
      );
    }
    const trigger = event.trigger as unknown as Record<string, unknown>;
    if (
      trigger.type === "actionStarted" ||
      trigger.type === "actionCancelled" ||
      trigger.type === "actionPerformed"
    ) {
      if (typeof trigger.actionId !== "string" || !actionIds.has(trigger.actionId)) {
        throw new Error(`StoryEvent ${event.id} references unknown action trigger: ${String(trigger.actionId)}`);
      }
    }
    if (trigger.type === "travelStarted") {
      if (
        typeof trigger.fromRegionId !== "string" ||
        !Object.prototype.hasOwnProperty.call(content.regions, trigger.fromRegionId)
      ) {
        throw new Error(
          `StoryEvent ${event.id} references unknown travel-start region: ${String(trigger.fromRegionId)}`
        );
      }
    }
    if (trigger.type === "scheduledBoundary") {
      if (typeof trigger.boundaryId !== "string" || trigger.boundaryId.trim().length === 0) {
        throw new Error(`StoryEvent ${event.id} scheduledBoundary boundaryId must be non-empty.`);
      }
    }
    if (trigger.type === "inLoopBoundary") {
      const sec = finiteNumber(trigger.sec, `StoryEvent ${event.id} inLoopBoundary sec`, {
        min: 0,
      });
      if (event.id === "evt_terminal_coupling_deadline" && sec !== 129600) {
        throw new Error("evt_terminal_coupling_deadline must remain exactly 129600 seconds.");
      }
      if (event.id === "evt_old_catastrophe_window_passed" && sec !== 172800) {
        throw new Error("evt_old_catastrophe_window_passed must remain exactly 172800 seconds.");
      }
    }
    if (trigger.type === "catastropheDeadlineReached") {
      if (typeof trigger.profileId !== "string" || !profileIds.has(trigger.profileId)) {
        throw new Error(`StoryEvent ${event.id} references unknown catastrophe profile: ${String(trigger.profileId)}`);
      }
    }
    if (
      correctedExpiryIds.has(event.id) &&
      (trigger.type !== "catastropheDeadlineReached" ||
        trigger.profileId !== "catastrophe_corrected")
    ) {
      throw new Error(
        `StoryEvent ${event.id} must remain a catastropheDeadlineReached hook for catastrophe_corrected.`
      );
    }

    validateReservedLoopStateWrites(event.effects, content, `StoryEvent ${event.id}`);
    validateRescueEffectContract(event.effects, `StoryEvent ${event.id}`);

    for (const [index, rawEffect] of event.effects.entries()) {
      const effect = rawEffect as unknown as Record<string, unknown>;
      const where = `StoryEvent ${event.id} effects[${index}]`;
      if (effect.type === "transitionLoopState") {
        if (
          typeof effect.machineId !== "string" ||
          !content.loopStateMachines ||
          !content.loopStateMachines[effect.machineId]
        ) {
          throw new Error(`${where} references unknown loop state machine: ${String(effect.machineId)}`);
        }
        const machine = content.loopStateMachines[effect.machineId];
        if (typeof effect.to !== "string" || !machine.states.includes(effect.to)) {
          throw new Error(`${where} references unknown target state: ${String(effect.to)}`);
        }
      }
      if (effect.type === "interruptActiveTask") {
        if (effect.actionId !== undefined) {
          if (typeof effect.actionId !== "string" || !actionIds.has(effect.actionId)) {
            throw new Error(`${where} references unknown action: ${String(effect.actionId)}`);
          }
        }
        if (effect.methodIds !== undefined) {
          if (!Array.isArray(effect.methodIds) || effect.methodIds.length === 0) {
            throw new Error(`${where} methodIds must be a non-empty array when present.`);
          }
          const action =
            typeof effect.actionId === "string" ? content.actions?.[effect.actionId] : undefined;
          const allowedMethodIds = action
            ? new Set(action.methods.map((method) => method.id))
            : allMethodIds;
          for (const methodId of effect.methodIds) {
            if (typeof methodId !== "string" || !allowedMethodIds.has(methodId)) {
              throw new Error(`${where} references unknown Method: ${String(methodId)}`);
            }
          }
        }
        if (
          effect.logText !== undefined &&
          (typeof effect.logText !== "string" || effect.logText.trim().length === 0)
        ) {
          throw new Error(`${where} logText must be non-blank when present.`);
        }
      }
      if (
        trigger.type === "catastropheDeadlineReached" &&
        (effect.type === "transitionLoopState" || effect.type === "interruptActiveTask" || effect.type === "forceAction" || effect.type === "scheduleBoundary" || effect.type === "beginLoopClock" || effect.type === "endLoop")
      ) {
        throw new Error(`${where} cannot mutate/escape physical catastrophe expiry.`);
      }
    }
  }

  for (const eventId of correctedExpiryIds) {
    if (!(content.storyEvents ?? []).some((event) => event.id === eventId)) {
      throw new Error(`Required corrected-catastrophe StoryEvent is missing: ${eventId}.`);
    }
  }
}

export function cloneContent(content: ContentIndex): ContentIndex {
  return JSON.parse(JSON.stringify(content)) as ContentIndex;
}

export function validateEditableContent(value: unknown): ContentIndex {
  if (!value || typeof value !== "object") throw new Error("Content must be a JSON object.");
  const content = value as Partial<ContentIndex>;
  if (!content.balance || typeof content.balance !== "object") throw new Error("Missing balance object.");
  if (!content.regions || typeof content.regions !== "object") throw new Error("Missing regions object.");
  if (!content.skills || typeof content.skills !== "object" || Array.isArray(content.skills)) {
    throw new Error("Missing skills object.");
  }
  if (!content.actions || typeof content.actions !== "object") throw new Error("Missing actions object.");
  if (!content.schools || typeof content.schools !== "object") throw new Error("Missing schools object.");
  if (!Array.isArray(content.storyEvents)) throw new Error("storyEvents must be an array.");
  if (!content.dialogues || typeof content.dialogues !== "object") throw new Error("Missing dialogues object.");
  if (!content.loreFragments || typeof content.loreFragments !== "object") throw new Error("Missing loreFragments object.");
  if (!content.journalTopics || typeof content.journalTopics !== "object") throw new Error("Missing journalTopics object.");
  if (!Array.isArray(content.flagsDefined)) throw new Error("flagsDefined must be an array.");
  if (!content.loopStateMachines || typeof content.loopStateMachines !== "object") throw new Error("Missing loopStateMachines object.");
  if (!content.catastropheProfiles || typeof content.catastropheProfiles !== "object") throw new Error("Missing catastropheProfiles object.");
  if (!content.deadlineKnowledge || typeof content.deadlineKnowledge !== "object") throw new Error("Missing deadlineKnowledge object.");
  const declaredFlags = new Set<string>();
  for (const flag of content.flagsDefined) {
    if (typeof flag !== "string" || flag.trim().length === 0) {
      throw new Error("flagsDefined entries must be non-empty strings.");
    }
    if (declaredFlags.has(flag)) throw new Error(`flagsDefined repeats persistent flag: ${flag}`);
    declaredFlags.add(flag);
  }
  if (!content.balance.mastery) throw new Error("Missing balance.mastery configuration.");
  const hardCapReps = content.balance.mastery.task?.hardCapReps;
  if (typeof hardCapReps !== "number" || !Number.isFinite(hardCapReps) || hardCapReps <= 0) {
    throw new Error("balance.mastery.task.hardCapReps must be a finite number greater than zero.");
  }

  validateSkillLearning(content);
  validateSurvival(content);
  validateDeadlineArchitecture(content);

  const methodIds = new Set(Object.values(content.actions).flatMap(action => action?.methods?.map(method => method?.id) ?? []));
  const courseActionIds = new Set<string>();
  for (const [id, skill] of Object.entries(content.skills)) {
    if (!skill || typeof skill !== "object") throw new Error(`Skill ${id} must be an object.`);
    if (skill.id !== id) throw new Error(`Skill key/id mismatch: ${id}`);
    if (typeof skill.id !== "string" || skill.id.trim().length === 0) {
      throw new Error(`Skill ${id} has invalid id.`);
    }
    if (typeof skill.name !== "string" || skill.name.trim().length === 0) {
      throw new Error(`Skill ${id} needs a non-blank name.`);
    }
    if (typeof skill.description !== "string" || skill.description.trim().length === 0) {
      throw new Error(`Skill ${id} needs a non-blank description.`);
    }
    const technique = skill.intermediateTechnique;
    if (technique !== undefined) {
      if (!technique || typeof technique.name !== "string" || !technique.name.trim() ||
        typeof technique.description !== "string" || !technique.description.trim() ||
        !declaredFlags.has(technique.flag) || !hasOwn(content.actions, technique.lessonActionId)) {
        throw new Error(`Skill ${id} has an invalid Intermediate technique or lesson reference.`);
      }
      if (technique.speed !== undefined) {
        finiteNumber(technique.speed?.multiplier, `Skill ${id} technique multiplier`, { min: 1, exclusiveMin: true });
        if (!Array.isArray(technique.speed?.methodIds) || technique.speed.methodIds.length === 0 ||
          technique.speed.methodIds.some(methodId => !methodIds.has(methodId))) {
          throw new Error(`Skill ${id} technique references an unknown method.`);
        }
      }
    }
    if (skill.intermediateCourseActionId !== undefined) {
      const courseId = skill.intermediateCourseActionId;
      const action = content.actions[courseId];
      if (!action?.persistentWork || action.category !== "Train" || action.actionKind === "explore" || courseActionIds.has(courseId)) {
        throw new Error(`Skill ${id} needs a unique training action with persistent work for its Intermediate course.`);
      }
      courseActionIds.add(courseId);
    }
  }
  validateSkillConditionReferences(
    content,
    content.skills,
    content.balance.skillLearning.competenceMax,
    content.balance.skillLearning.instructionCap ?? content.balance.skillLearning.competenceMax,
  );

  for (const [id, region] of Object.entries(content.regions)) {
    if (!region || region.id !== id) throw new Error(`Region key/id mismatch: ${id}`);
    validateConditionList(region.unlockCondition, content, `Region ${id} unlockCondition`, false, false);
    validateConditionList(region.exploration?.visibleIf, content, `Region ${id} exploration.visibleIf`, false, false);
    if (!Array.isArray(region.travelEdges)) throw new Error(`Region ${id} has no travelEdges array.`);
    if (region.arrivalEncounter !== undefined) {
      const encounter = region.arrivalEncounter;
      if (!encounter || !content.actions?.[encounter.actionId] || content.actions[encounter.actionId].regionId !== id) throw new Error(`Region ${id} arrivalEncounter must reference an action in that region.`);
      validateConditionList(encounter.safeIf, content, `Region ${id} arrivalEncounter.safeIf`, true);
    }
    for (const [milestoneIndex, milestone] of (region.exploration?.milestones ?? []).entries()) {
      const milestoneWhere = `Region ${id} exploration milestone[${milestoneIndex}]`;
      if (milestone.backfillFromSurvey !== undefined && typeof milestone.backfillFromSurvey !== "boolean") {
        throw new Error(`${milestoneWhere} backfillFromSurvey must be boolean.`);
      }
      validateReservedLoopStateWrites(
        milestone.effects,
        content,
        milestoneWhere
      );
      validateRescueEffectContract(milestone.effects, milestoneWhere);
    }
    for (const edge of region.travelEdges) {
      const edgeWhere = `Region ${id} travel edge to ${edge.toRegionId}`;
      validateSemantics(edge, edgeWhere);
      finiteNumber(edge.baseTimeCostSec, `${edgeWhere} baseTimeCostSec`, {
        min: 0,
        exclusiveMin: true,
      });
      if (edge.baseTimeOverride !== undefined) {
        const override = edge.baseTimeOverride as unknown as Record<string, unknown>;
        if (!override || typeof override !== "object" || Array.isArray(override)) {
          throw new Error(`${edgeWhere} baseTimeOverride must be an object.`);
        }
        validateConditionList(
          override.conditions,
          content,
          `${edgeWhere} baseTimeOverride.conditions`,
          true
        );
        finiteNumber(
          override.baseTimeCostSec,
          `${edgeWhere} baseTimeOverride.baseTimeCostSec`,
          { min: 0, exclusiveMin: true }
        );
        if (typeof override.activeLabel !== "string" || override.activeLabel.trim().length === 0) {
          throw new Error(`${edgeWhere} baseTimeOverride.activeLabel must be a non-blank string.`);
        }
      }
    }
  }
  const persistentWorkKeys = new Set<string>();
  for (const [id, action] of Object.entries(content.actions)) {
    if (!action || action.id !== id) throw new Error(`Action key/id mismatch: ${id}`);
    if (!Array.isArray(action.methods) || action.methods.length === 0) {
      throw new Error(`Action ${id} needs at least one method.`);
    }
    validateSemantics(action, `Action ${id}`);
    validateConditionList(action.visibleIf, content, `Action ${id} visibleIf`, false, false);
    if (action.persistentWork !== undefined) {
      const work = action.persistentWork;
      if (!work || typeof work !== "object" || Array.isArray(work) ||
        typeof work.key !== "string" || !/^(work_[a-zA-Z0-9_]+|explore_[a-zA-Z0-9_]+)$/.test(work.key)) {
        throw new Error(`Action ${id} persistentWork needs a stable work_/explore_ key.`);
      }
      if (action.actionKind === "explore"
        ? work.key !== `explore_${action.regionId}` || work.goal !== 100
        : !work.key.startsWith("work_")) {
        throw new Error(`Action ${id} persistentWork must use its own research key or the exact region survey key with goal 100.`);
      }
      finiteNumber(work.goal, `Action ${id} persistentWork.goal`, { min: 0, exclusiveMin: true });
      finiteNumber(work.unitsPerAction, `Action ${id} persistentWork.unitsPerAction`, { min: 0, exclusiveMin: true });
      if (work.unitsPerAction > work.goal) throw new Error(`Action ${id} persistentWork unitsPerAction cannot exceed goal.`);
      if (persistentWorkKeys.has(work.key)) throw new Error(`Duplicate persistentWork key: ${work.key}.`);
      persistentWorkKeys.add(work.key);
      if (action.repeatable === false) throw new Error(`Action ${id} persistentWork must be repeatable.`);
      if (work.completionEffects !== undefined && !Array.isArray(work.completionEffects)) {
        throw new Error(`Action ${id} persistentWork.completionEffects must be an array.`);
      }
      validateReservedLoopStateWrites(work.completionEffects, content, `Action ${id} work completion`);
      validateRescueEffectContract(work.completionEffects, `Action ${id} work completion`);
    }
    const methodIds = new Set<string>();
    for (const method of action.methods) {
      if (typeof method.id !== "string" || method.id.trim().length === 0) {
        throw new Error(`Action ${id} has a Method with a blank id.`);
      }
      if (methodIds.has(method.id)) throw new Error(`Action ${id} repeats Method id: ${method.id}`);
      methodIds.add(method.id);
      if (action.persistentWork && ((method.grants?.length ?? 0) > 0 || method.onceSolvedFlag)) {
        throw new Error(`Action ${id} persistentWork methods cannot grant rewards or onceSolved flags.`);
      }
      validateSemantics(method, `Action ${id} method ${method.id}`);
      validateMethodConditionContract(
        method as unknown as Record<string, unknown>,
        content,
        `Action ${id} method ${method.id}`
      );
      validateMethodHealthContract(
        method as unknown as Record<string, unknown>,
        `Action ${id} method ${method.id}`
      );
      for (const [costIndex, cost] of (method.costs ?? []).entries()) {
        if (!content.resources || !hasOwn(content.resources, cost.resourceId)) {
          throw new Error(`Action ${id} method ${method.id} costs[${costIndex}] references unknown resource: ${cost.resourceId}`);
        }
        finiteNumber(cost.amount, `Action ${id} method ${method.id} costs[${costIndex}] amount`, {
          min: 0,
          exclusiveMin: true,
        });
      }
      for (const [grantIndex, grant] of (method.grants ?? []).entries()) {
        if (
          grant.type === "setLoopFlag" &&
          content.loopStateMachines &&
          hasOwn(content.loopStateMachines, grant.flag)
        ) {
          throw new Error(
            `Action ${id} method ${method.id} grants[${grantIndex}] cannot write loop state machine "${grant.flag}" with setLoopFlag; use transitionLoopState.`
          );
        }
        if (grant.type !== "resource") continue;
        if (!content.resources || !hasOwn(content.resources, grant.resourceId)) {
          throw new Error(`Action ${id} method ${method.id} grants[${grantIndex}] references unknown resource: ${grant.resourceId}`);
        }
        finiteNumber(grant.amount, `Action ${id} method ${method.id} grants[${grantIndex}] amount`, {
          min: 0,
          exclusiveMin: true,
        });
      }
      if ("persistence" in method) {
        throw new Error(`Action ${id} method ${method.id} cannot override persistence semantics.`);
      }
      validateMethodSkillRelationship(
        method as unknown as Record<string, unknown>,
        content.skills,
        content.balance.skillLearning.challengeProfiles,
        `Action ${id} method ${method.id}`
      );
    }
  }
  for (const [id, school] of Object.entries(content.schools)) {
    if (!school || school.id !== id) throw new Error(`School key/id mismatch: ${id}`);
    validateConditionList(school.unlockCondition, content, `School ${id} unlockCondition`, false, false);
    validateConditionList(school.nameKnownIf, content, `School ${id} nameKnownIf`, true);
    if (school.studySemantics !== undefined) validateSemantics(school.studySemantics, `School ${id} study`);
  }
  for (const [id, generator] of Object.entries(content.generators ?? {})) {
    validateConditionList(generator.unlock, content, `Generator ${id} unlock`, false, false);
  }
  for (const event of content.storyEvents) {
    validateConditionList(event.conditions, content, `StoryEvent ${event.id} conditions`, false, false);
  }
  validateStoryEventArchitecture(content);
  for (const [id, dialogue] of Object.entries(content.dialogues)) {
    for (const [lineIndex, line] of dialogue.lines.entries()) {
      for (const [choiceIndex, choice] of (line.choices ?? []).entries()) {
        const choiceWhere = `Dialogue ${id} line ${lineIndex} choice ${choiceIndex}`;
        validateReservedLoopStateWrites(choice.effects, content, choiceWhere);
        validateRescueEffectContract(
          choice.effects,
          choiceWhere
        );
        validateConditionList(
          choice.conditions,
          content,
          `Dialogue ${id} line ${lineIndex} choice ${choiceIndex} conditions`,
          false,
          false
        );
      }
    }
    for (const [variantIndex, variant] of (dialogue.loopVariants ?? []).entries()) {
      validateConditionList(
        [variant.condition],
        content,
        `Dialogue ${id} loopVariant ${variantIndex} condition`,
        false,
        false
      );
    }
  }
  return content as ContentIndex;
}

export function validateRepositoryContentSemantics(content: ContentIndex): ContentIndex {
  validateEditableContent(content);
  const requireExplicit = (value: ActionSemanticsDef, where: string): void => {
    if (value.category === undefined || value.exertion === undefined || value.persistence === undefined) {
      throw new Error(`${where} must declare category, exertion and persistence semantics.`);
    }
  };

  for (const action of Object.values(content.actions)) {
    requireExplicit(action, `Action ${action.id}`);
  }
  for (const region of Object.values(content.regions)) {
    for (const edge of region.travelEdges) {
      requireExplicit(edge, `Region ${region.id} travel edge to ${edge.toRegionId}`);
    }
  }
  for (const school of Object.values(content.schools)) {
    if (!school.studySemantics) throw new Error(`School ${school.id} must declare study semantics.`);
    requireExplicit(school.studySemantics, `School ${school.id} study`);
  }
  return content;
}

export function hasStoredContentOverride(): boolean {
  if (typeof localStorage === "undefined") return false;
  return localStorage.getItem(CONTENT_OVERRIDE_KEY) !== null;
}

export function loadStoredContentOverride(base: ContentIndex): ContentIndex {
  if (typeof localStorage === "undefined") return base;
  const raw = localStorage.getItem(CONTENT_OVERRIDE_KEY);
  if (!raw) return base;
  try {
    return validateEditableContent(JSON.parse(raw));
  } catch (error) {
    console.error("[content] invalid local admin override; using repository content", error);
    return base;
  }
}

export function saveStoredContentOverride(content: ContentIndex): void {
  if (typeof localStorage === "undefined") throw new Error("Browser localStorage is unavailable.");
  localStorage.setItem(CONTENT_OVERRIDE_KEY, JSON.stringify(validateEditableContent(content)));
}

export function clearStoredContentOverride(): void {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(CONTENT_OVERRIDE_KEY);
}

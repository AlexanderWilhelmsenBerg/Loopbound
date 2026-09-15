import {
  ACTION_CATEGORIES,
  ACTION_EXERTIONS,
  ACTION_PERSISTENCE_SEMANTICS,
  type ActionSemanticsDef,
  type ContentIndex,
} from "../model/content";

export const CONTENT_OVERRIDE_KEY = "loopbound-content-override-v1";

const actionCategories = new Set<string>(ACTION_CATEGORIES);
const actionExertions = new Set<string>(ACTION_EXERTIONS);
const actionPersistence = new Set<string>(ACTION_PERSISTENCE_SEMANTICS);

function validateSkillConditionReferences(
  node: unknown,
  skills: Record<string, unknown>,
  where = "Content"
): void {
  if (Array.isArray(node)) {
    node.forEach((child, index) => validateSkillConditionReferences(child, skills, `${where}[${index}]`));
    return;
  }
  if (!node || typeof node !== "object") return;
  const record = node as Record<string, unknown>;
  if (record.type === "skillAtLeast") {
    if (typeof record.skillId !== "string" || record.skillId.trim().length === 0) {
      throw new Error(`${where} skillAtLeast needs a non-empty skillId.`);
    }
    if (!(record.skillId in skills)) {
      throw new Error(`${where} references unknown Skill: ${record.skillId}`);
    }
    if (
      typeof record.competence !== "number" ||
      !Number.isFinite(record.competence) ||
      record.competence <= 0
    ) {
      throw new Error(`${where} skillAtLeast competence must be a finite number greater than zero.`);
    }
  }
  for (const [key, child] of Object.entries(record)) {
    validateSkillConditionReferences(child, skills, `${where}.${key}`);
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
  if (!content.balance.mastery) throw new Error("Missing balance.mastery configuration.");
  const hardCapReps = content.balance.mastery.task?.hardCapReps;
  if (typeof hardCapReps !== "number" || !Number.isFinite(hardCapReps) || hardCapReps <= 0) {
    throw new Error("balance.mastery.task.hardCapReps must be a finite number greater than zero.");
  }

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
  }
  validateSkillConditionReferences(content, content.skills);

  for (const [id, region] of Object.entries(content.regions)) {
    if (!region || region.id !== id) throw new Error(`Region key/id mismatch: ${id}`);
    if (!Array.isArray(region.travelEdges)) throw new Error(`Region ${id} has no travelEdges array.`);
    for (const edge of region.travelEdges) {
      validateSemantics(edge, `Region ${id} travel edge to ${edge.toRegionId}`);
    }
  }
  for (const [id, action] of Object.entries(content.actions)) {
    if (!action || action.id !== id) throw new Error(`Action key/id mismatch: ${id}`);
    if (!Array.isArray(action.methods) || action.methods.length === 0) {
      throw new Error(`Action ${id} needs at least one method.`);
    }
    validateSemantics(action, `Action ${id}`);
    for (const method of action.methods) {
      validateSemantics(method, `Action ${id} method ${method.id}`);
      if ("persistence" in method) {
        throw new Error(`Action ${id} method ${method.id} cannot override persistence semantics.`);
      }
    }
  }
  for (const [id, school] of Object.entries(content.schools)) {
    if (!school || school.id !== id) throw new Error(`School key/id mismatch: ${id}`);
    if (school.studySemantics !== undefined) validateSemantics(school.studySemantics, `School ${id} study`);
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
  const checked = validateEditableContent(content);
  localStorage.setItem(CONTENT_OVERRIDE_KEY, JSON.stringify(checked));
}

export function clearStoredContentOverride(): void {
  if (typeof localStorage !== "undefined") localStorage.removeItem(CONTENT_OVERRIDE_KEY);
}

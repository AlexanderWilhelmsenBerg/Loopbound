import type { ContentIndex } from "../model/content";

export const CONTENT_OVERRIDE_KEY = "loopbound-content-override-v1";

export function cloneContent(content: ContentIndex): ContentIndex {
  return JSON.parse(JSON.stringify(content)) as ContentIndex;
}

export function validateEditableContent(value: unknown): ContentIndex {
  if (!value || typeof value !== "object") throw new Error("Content must be a JSON object.");
  const content = value as Partial<ContentIndex>;
  if (!content.balance || typeof content.balance !== "object") throw new Error("Missing balance object.");
  if (!content.regions || typeof content.regions !== "object") throw new Error("Missing regions object.");
  if (!content.actions || typeof content.actions !== "object") throw new Error("Missing actions object.");
  if (!Array.isArray(content.storyEvents)) throw new Error("storyEvents must be an array.");
  if (!content.dialogues || typeof content.dialogues !== "object") throw new Error("Missing dialogues object.");
  if (!content.loreFragments || typeof content.loreFragments !== "object") throw new Error("Missing loreFragments object.");
  if (!content.journalTopics || typeof content.journalTopics !== "object") throw new Error("Missing journalTopics object.");
  if (!content.balance.mastery) throw new Error("Missing balance.mastery configuration.");

  for (const [id, region] of Object.entries(content.regions)) {
    if (!region || region.id !== id) throw new Error(`Region key/id mismatch: ${id}`);
    if (!Array.isArray(region.travelEdges)) throw new Error(`Region ${id} has no travelEdges array.`);
  }
  for (const [id, action] of Object.entries(content.actions)) {
    if (!action || action.id !== id) throw new Error(`Action key/id mismatch: ${id}`);
    if (!Array.isArray(action.methods) || action.methods.length === 0) {
      throw new Error(`Action ${id} needs at least one method.`);
    }
  }
  return content as ContentIndex;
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

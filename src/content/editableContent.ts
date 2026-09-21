import type { ContentIndex } from "../model/content";
import frameworkJson from "./framework.json";
import { cloneContent, loadStoredContentOverride } from "./runtimeOverrides";

interface FrameworkMetadata {
  mapPositions?: Record<string, { x: number; y: number }>;
  actionMasteryGroups?: Record<string, string>;
  /** Keys use actionId.methodId. Useful for long continuous-practice tuning. */
  practiceRatesPerSecond?: Record<string, number>;
}

/** Apply cross-cutting metadata kept in one easy-to-edit JSON file. */
export function applyFrameworkMetadata(base: ContentIndex): ContentIndex {
  const content = cloneContent(base);
  const framework = frameworkJson as FrameworkMetadata;

  for (const [regionId, point] of Object.entries(framework.mapPositions ?? {})) {
    if (content.regions[regionId]) content.regions[regionId].mapPosition = { ...point };
  }
  for (const [actionId, groupId] of Object.entries(framework.actionMasteryGroups ?? {})) {
    if (content.actions[actionId] && !content.actions[actionId].masteryGroup) {
      content.actions[actionId].masteryGroup = groupId;
    }
  }
  for (const [key, rate] of Object.entries(framework.practiceRatesPerSecond ?? {})) {
    const split = key.lastIndexOf(".");
    if (split <= 0) continue;
    const actionId = key.slice(0, split);
    const methodId = key.slice(split + 1);
    const method = content.actions[actionId]?.methods.find((candidate) => candidate.id === methodId);
    if (method?.practice && Number.isFinite(rate) && rate > 0) {
      method.practice.repsPerLoopSec = rate;
    }
  }
  return content;
}

/** Browser game content = repository JSON + framework metadata + optional local
 * Content Studio override. */
export function prepareEditableContent(base: ContentIndex): ContentIndex {
  return loadStoredContentOverride(applyFrameworkMetadata(base));
}

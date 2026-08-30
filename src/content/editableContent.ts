import type { ContentIndex } from "../model/content";
import frameworkJson from "./framework.json";
import { cloneContent, loadStoredContentOverride } from "./runtimeOverrides";

interface FrameworkMetadata {
  mapPositions?: Record<string, { x: number; y: number }>;
  actionMasteryGroups?: Record<string, string>;
}

/** Apply small framework-level metadata kept in one easy-to-edit JSON file.
 * The content packs remain the source for story/actions; framework.json holds
 * cross-cutting editor data such as map coordinates and mastery families. */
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
  return content;
}

/** Browser game content = repository JSON + framework metadata + optional local
 * Content Studio override. Node tests receive only repository data. */
export function prepareEditableContent(base: ContentIndex): ContentIndex {
  return loadStoredContentOverride(applyFrameworkMetadata(base));
}

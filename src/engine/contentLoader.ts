import type { BalanceConfig, ContentIndex, ContentPack, SchoolDef } from "../model/content";
import type { SchoolId } from "../model/types";

export const ENGINE_VERSION = 1;

/** Merge content packs (in manifest order) into one indexed lookup table.
 *  Later packs may add to — but not silently overwrite — earlier ones;
 *  duplicate ids throw loudly in dev per spec §4. */
export function buildContentIndex(balance: BalanceConfig, packs: ContentPack[]): ContentIndex {
  const idx: ContentIndex = {
    packs: [],
    balance,
    npcs: {},
    resources: {},
    skills: {},
    regions: {},
    actions: {},
    generators: {},
    schools: {} as Record<SchoolId, SchoolDef>,
    storyEvents: [],
    dialogues: {},
    loreFragments: {},
    journalTopics: {},
    deposits: {},
    loopStateMachines: {},
    catastropheProfiles: {},
    deadlineKnowledge: {},
    flagsDefined: [],
  };

  const put = <T extends { id: string }>(map: Record<string, T>, items: T[] | undefined, kind: string, packId: string) => {
    for (const item of items ?? []) {
      if (map[item.id]) {
        throw new Error(`[content] duplicate ${kind} id "${item.id}" in pack "${packId}"`);
      }
      map[item.id] = item;
    }
  };

  for (const pack of packs) {
    if (pack.minEngineVersion && pack.minEngineVersion > ENGINE_VERSION) {
      throw new Error(
        `[content] pack "${pack.packId}" requires engine v${pack.minEngineVersion}, this is v${ENGINE_VERSION}`
      );
    }
    idx.packs.push(pack.packId);
    put(idx.npcs, pack.npcs, "npc", pack.packId);
    put(idx.resources, pack.resources, "resource", pack.packId);
    put(idx.skills, pack.skills, "skill", pack.packId);
    put(idx.regions, pack.regions, "region", pack.packId);
    put(idx.actions, pack.actions, "action", pack.packId);
    put(idx.generators, pack.generators, "generator", pack.packId);
    put(idx.dialogues, pack.dialogues, "dialogue", pack.packId);
    put(idx.loreFragments, pack.loreFragments, "lore", pack.packId);
    put(idx.journalTopics, pack.journalTopics, "journalTopic", pack.packId);
    put(idx.deposits, pack.deposits, "deposit", pack.packId);
    put(idx.loopStateMachines, pack.loopStateMachines, "loop state machine", pack.packId);
    put(idx.catastropheProfiles, pack.catastropheProfiles, "catastrophe profile", pack.packId);
    put(idx.deadlineKnowledge, pack.deadlineKnowledge, "deadline Knowledge", pack.packId);
    for (const flag of pack.flagsDefined ?? []) {
      if (!idx.flagsDefined.includes(flag)) idx.flagsDefined.push(flag);
    }
    for (const school of pack.schools ?? []) {
      idx.schools[school.id] = school;
    }
    for (const evt of pack.storyEvents ?? []) {
      if (idx.storyEvents.some((e) => e.id === evt.id)) {
        throw new Error(`[content] duplicate storyEvent id "${evt.id}" in pack "${pack.packId}"`);
      }
      idx.storyEvents.push(evt);
    }
  }
  return idx;
}

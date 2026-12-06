import type { ContentPack } from "../../model/content";
import globalJson from "./global.json";
import orchardJson from "./orchard.json";
import hollowJson from "./hollow.json";
import bellhollowJson from "./bellhollow.json";
import banditCampJson from "./bandit-camp.json";
import towerJson from "./tower.json";
import wildHerbsJson from "./wild-herbs.json";
import localErrandsJson from "./local-errands.json";
import forestPathJson from "./forest-path.json";
import orderJson from "./order.json";

const SOURCE_PACKS = [
  globalJson,
  orchardJson,
  hollowJson,
  bellhollowJson,
  banditCampJson,
  towerJson,
  wildHerbsJson,
  localErrandsJson,
  forestPathJson,
].map((pack) => pack as unknown as ContentPack);

const ORDERED_KEYS = [
  "npcs",
  "resources",
  "skills",
  "regions",
  "actions",
  "generators",
  "schools",
  "storyEvents",
  "dialogues",
  "loreFragments",
  "journalTopics",
  "deposits",
  "loopStateMachines",
  "catastropheProfiles",
  "deadlineKnowledge",
] as const;

type OrderedKey = (typeof ORDERED_KEYS)[number];
type OrderedItem = { id: string };
type StoryOrder = Partial<Record<OrderedKey, string[]>>;

/**
 * Compose the location-focused authoring files back into the single logical
 * Act 1 pack expected by the rest of the engine. `order.json` preserves the
 * pre-split array order, which keeps action presentation and event priority
 * semantics stable while letting authors work in much smaller files.
 */
export function composeAct1SourcePack(): ContentPack {
  const order = orderJson as unknown as StoryOrder;
  const composed: Record<string, unknown> = {
    packId: "act1_kidnapping",
    version: Math.max(...SOURCE_PACKS.map((pack) => pack.version)),
    minEngineVersion: Math.max(...SOURCE_PACKS.map((pack) => pack.minEngineVersion ?? 1)),
  };

  for (const key of ORDERED_KEYS) {
    const combined = SOURCE_PACKS.flatMap((pack) => ((pack[key] ?? []) as OrderedItem[]));
    if (combined.length === 0) continue;

    const byId = new Map(combined.map((item) => [item.id, item]));
    const orderedIds = order[key] ?? [];
    const ordered = orderedIds.map((id) => byId.get(id)).filter((item): item is OrderedItem => Boolean(item));
    const listed = new Set(orderedIds);
    const additions = combined.filter((item) => !listed.has(item.id));
    composed[key] = [...ordered, ...additions];
  }

  composed.flagsDefined = [
    ...new Set(SOURCE_PACKS.flatMap((pack) => pack.flagsDefined ?? [])),
  ];

  return composed as unknown as ContentPack;
}

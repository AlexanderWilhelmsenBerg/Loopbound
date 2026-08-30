import type { BalanceConfig, ContentIndex, ContentPack } from "../model/content";
import { buildContentIndex } from "../engine/contentLoader";
import balanceJson from "./balance.json";
import manifestJson from "./manifest.json";
import coreJson from "./core.json";
import act1Json from "./act1.json";
import prologueExpansionJson from "./prologue-expansion.json";

function patchedAct1Pack(): ContentPack {
  const pack = JSON.parse(JSON.stringify(act1Json)) as ContentPack;

  // Loop 1 now follows the bandits through several grounded locations instead
  // of jumping directly from Orchard Row to the Hollow.
  const orchard = pack.regions?.find((region) => region.id === "orchard_row");
  if (orchard) {
    orchard.travelEdges = [{ toRegionId: "orchard_gate", baseTimeCostSec: 300 }];
  }

  // The kidnapping is a hard phase boundary. Once the raid happens, ordinary
  // orchard chores disappear; the player must choose how to respond.
  for (const action of pack.actions ?? []) {
    if (action.regionId !== "orchard_row" || action.id === "act_follow_bandits") continue;
    action.visibleIf = [
      ...(action.visibleIf ?? []),
      { type: "loopFlag", flag: "raid_happened", equals: false },
    ];
  }
  const shadow = pack.actions?.find((action) => action.id === "act_follow_bandits");
  if (shadow) {
    shadow.displayName = "Shadow the bandits";
    shadow.description = "Torchlight, moving fast toward the treeline. Stay low. Stay quiet. Do not lose them.";
  }

  // The legacy timeout dialogue explicitly says the player stayed in the
  // orchard. Once the chase has left the orchard, the expansion pack owns the
  // equivalent generic "lost the trail" deadline instead.
  const orchardStranded = pack.storyEvents?.find((event) => event.id === "evt_orchard_stranded");
  if (orchardStranded) {
    orchardStranded.conditions = [
      ...(orchardStranded.conditions ?? []),
      { type: "loopFlag", flag: "left_orchard", equals: false },
    ];
  }

  return pack;
}

// Static import registry (bundlers need static paths). Main act packs are
// manifest-driven. The prologue expansion is deliberately applied after Act 1
// because it extends that act's opening route graph without duplicating ids.
const PACK_REGISTRY: Record<string, ContentPack> = {
  core: coreJson as unknown as ContentPack,
  act1_kidnapping: patchedAct1Pack(),
};

export function loadContent(): ContentIndex {
  const packs = manifestJson.packs.map((id) => {
    const pack = PACK_REGISTRY[id];
    if (!pack) throw new Error(`[content] manifest lists unknown pack "${id}"`);
    return pack;
  });
  packs.push(prologueExpansionJson as unknown as ContentPack);
  return buildContentIndex(balanceJson as BalanceConfig, packs);
}

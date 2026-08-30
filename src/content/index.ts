import type { BalanceConfig, ContentIndex, ContentPack } from "../model/content";
import { buildContentIndex } from "../engine/contentLoader";
import { mapKnowledgeFlag } from "../engine/LoopManager";
import balanceJson from "./balance.json";
import manifestJson from "./manifest.json";
import coreJson from "./core.json";
import act1Json from "./act1.json";
import prologueExpansionJson from "./prologue-expansion.json";

function clonePack(json: unknown): ContentPack {
  return JSON.parse(JSON.stringify(json)) as ContentPack;
}

function addRegionReveal(pack: ContentPack, eventId: string, regionId: string): void {
  const event = pack.storyEvents?.find((candidate) => candidate.id === eventId);
  if (!event) return;
  const flag = mapKnowledgeFlag(regionId);
  if (event.effects.some((effect) => effect.type === "setFlag" && effect.flag === flag)) return;
  event.effects.push({ type: "setFlag", flag, value: true });
}

function patchedCorePack(): ContentPack {
  const pack = clonePack(coreJson);
  // Bellhollow is home, not a mystery. Knowing a place exists no longer means
  // the route to it is currently passable.
  const bellhollow = pack.regions?.find((region) => region.id === "village_bellhollow");
  if (bellhollow) bellhollow.mapKnownFromStart = true;
  return pack;
}

function patchedAct1Pack(): ContentPack {
  const pack = clonePack(act1Json);

  // Loop 1 now follows the bandits through several grounded locations instead
  // of jumping directly from Orchard Row to the Hollow.
  const orchard = pack.regions?.find((region) => region.id === "orchard_row");
  if (orchard) {
    orchard.travelEdges = [{ toRegionId: "orchard_gate", baseTimeCostSec: 300 }];
    orchard.mapKnownFromStart = true;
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

  // Map knowledge is earned by story information, not by dumping every region
  // on-screen up front. Existing Act 1 beats now reveal the places they teach.
  addRegionReveal(pack, "evt_sentry_down", "forest_path");
  addRegionReveal(pack, "evt_camp_reveal", "wizard_tower_outer");
  addRegionReveal(pack, "evt_eavesdropped", "wizard_tower_outer");
  addRegionReveal(pack, "evt_gossip_wizard", "wizard_tower_outer");

  pack.storyEvents = pack.storyEvents ?? [];
  if (!pack.storyEvents.some((event) => event.id === "evt_map_spot_bandit_camp")) {
    pack.storyEvents.push({
      id: "evt_map_spot_bandit_camp",
      trigger: { type: "location", regionId: "forest_path" },
      conditions: [{ type: "flag", flag: "wore_amulet_once", equals: true }],
      priority: 20,
      effects: [{ type: "setFlag", flag: mapKnowledgeFlag("bandit_camp"), value: true }],
    });
  }
  if (!pack.storyEvents.some((event) => event.id === "evt_map_reveal_ritual_chamber")) {
    pack.storyEvents.push({
      id: "evt_map_reveal_ritual_chamber",
      trigger: { type: "actionPerformed", actionId: "act_crack_tower_gate_lock" },
      priority: 20,
      effects: [{ type: "setFlag", flag: mapKnowledgeFlag("wizard_tower_inner"), value: true }],
    });
  }

  return pack;
}

function patchedProloguePack(): ContentPack {
  const pack = clonePack(prologueExpansionJson);
  addRegionReveal(pack, "evt_chase_started", "orchard_gate");
  addRegionReveal(pack, "evt_old_stile", "briar_lane");
  addRegionReveal(pack, "evt_briar_lane", "creek_ford");
  addRegionReveal(pack, "evt_creek_trail_found", "fallen_oak");
  addRegionReveal(pack, "evt_fallen_oak", "amulet_hollow");
  return pack;
}

// Static import registry (bundlers need static paths). Main act packs are
// manifest-driven. The prologue expansion is deliberately applied after Act 1
// because it extends that act's opening route graph without duplicating ids.
const PACK_REGISTRY: Record<string, ContentPack> = {
  core: patchedCorePack(),
  act1_kidnapping: patchedAct1Pack(),
};

export function loadContent(): ContentIndex {
  const packs = manifestJson.packs.map((id) => {
    const pack = PACK_REGISTRY[id];
    if (!pack) throw new Error(`[content] manifest lists unknown pack "${id}"`);
    return pack;
  });
  packs.push(patchedProloguePack());
  return buildContentIndex(balanceJson as BalanceConfig, packs);
}

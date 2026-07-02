import type { BalanceConfig, ContentIndex, ContentPack } from "../model/content";
import { buildContentIndex } from "../engine/contentLoader";
import balanceJson from "./balance.json";
import manifestJson from "./manifest.json";
import coreJson from "./core.json";
import act1Json from "./act1.json";

// Static import registry (bundlers need static paths). Adding a pack is:
// 1 JSON file + 1 import line + 1 manifest entry. Order comes from the manifest.
const PACK_REGISTRY: Record<string, ContentPack> = {
  core: coreJson as unknown as ContentPack,
  act1_kidnapping: act1Json as unknown as ContentPack,
};

export function loadContent(): ContentIndex {
  const packs = manifestJson.packs.map((id) => {
    const pack = PACK_REGISTRY[id];
    if (!pack) throw new Error(`[content] manifest lists unknown pack "${id}"`);
    return pack;
  });
  return buildContentIndex(balanceJson as BalanceConfig, packs);
}

import type { ContentIndex } from "../../model/content";
import type { AreaLayout } from "./areaState";

const art = new Set(`tree wall yew thicket post birch gravel cloth cart sack stump track shrub rock stone snare
tent supply command patched fire crate table barrel logs fence tower cistern lamp reed house well pen openPen
beacon slab bridge gate mill wheel pier boat bell floodBell hood shut rope scale kiln seal orchard basket spill rail hoof
brokenReed brokenHedge fallen glint`.split(/\s+/));
const conditions: Record<string, string[]> = {
  forest_path: ["cart", "sack", "descent", "herb"],
  bandit_camp: ["inside", "watch", "supply"],
  witch_clearing: ["penned", "released"],
  ridge_beacon: ["road", "post"],
  bell_relay: ["tied", "uncovered", "shut"],
  orchard_row: ["raid", "beforeRaid"],
  creek_ford: ["read"],
  fallen_oak: ["drop"],
};

function point([x, y]: number[]) {
  return Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 36 && y >= 0 && y <= 24;
}

// Used by the editor before a write and by the content regression suite.
// Groves may straddle the frame. Anchors must remain inside it.
export function validateAreas(layouts: Record<string, AreaLayout>, content: ContentIndex) {
  const separateMaps = new Set(["amulet_hollow", "village_bellhollow", "wizard_tower_inner"]);
  for (const id of Object.keys(content.regions)) {
    if (!separateMaps.has(id) && !layouts[id]) throw new Error("Missing area map " + id);
  }
  for (const [id, layout] of Object.entries(layouts)) {
    const region = content.regions[id];
    if (!region || separateMaps.has(id) || !layout.title?.trim() || !Number.isInteger(layout.columns) || layout.columns < 3 ||
        !point(layout.hero) || (layout.resident && !point(layout.resident)) ||
        !/^[-a-z0-9_]+\.webp$/.test(layout.terrain)) throw new Error("Invalid area map " + id);
    const allowed = new Set([...(conditions[id] ?? []), ...(region.exploration?.milestones.map(m => m.id) ?? [])]);
    for (const item of [...layout.props, ...layout.trails, ...layout.stops]) {
      if (item.when !== undefined && !allowed.has(item.when)) throw new Error(id + " has unknown map condition " + item.when);
    }
    const ids = new Set<string>();
    if (!layout.stops.some(stop => !stop.when)) throw new Error(id + " needs a visible starting place");
    for (const stop of layout.stops) {
      if (!stop.id || ids.has(stop.id) || !stop.name?.trim() || !point([stop.x, stop.y])) {
        throw new Error(id + " has an invalid or duplicate map stop " + stop.id);
      }
      ids.add(stop.id);
      for (const action of stop.actions ?? []) {
        if (content.actions[action]?.regionId !== id) throw new Error(id + " cannot link map action " + action);
      }
    }
    for (const prop of layout.props) {
      if (!point([prop.x, prop.y]) || !art.has(prop.art) ||
          (prop.painted !== undefined && typeof prop.painted !== "boolean") || (prop.size !== undefined && !(prop.size > 0 && Number.isFinite(prop.size)))) {
        throw new Error(id + " has an invalid map prop " + prop.art);
      }
    }
    for (const grove of layout.trees) {
      if (grove.length !== 5 || !grove.every(Number.isFinite) || grove[2] <= 0 || grove[3] <= 0 ||
          !Number.isInteger(grove[4]) || grove[4] < 1 || grove[4] > 200) throw new Error(id + " has an invalid grove");
    }
    for (const trail of layout.trails) {
      if (!trail.when || !/^M[-\d., MLQTSCHVZ]+$/i.test(trail.d)) throw new Error(id + " has an invalid discovery trail");
    }
  }
}

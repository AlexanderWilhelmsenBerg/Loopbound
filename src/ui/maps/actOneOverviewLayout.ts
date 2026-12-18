// Illustrated positions live with the presentation. They never drive movement or gates.
type AtlasPoint = { x: number; y: number };

export const actOneOverviewPins: Readonly<Record<string, AtlasPoint>> = {
  orchard_row: { x: 233, y: 421 },
  orchard_gate: { x: 363, y: 367 },
  briar_lane: { x: 420, y: 230 },
  creek_ford: { x: 519, y: 297 },
  fallen_oak: { x: 637, y: 194 },
  amulet_hollow: { x: 725, y: 337 },
  village_bellhollow: { x: 495, y: 462 },
  forest_path: { x: 791, y: 206 },
  bandit_camp: { x: 1012, y: 243 },
  wizard_tower_outer: { x: 941, y: 116 },
  wizard_tower_inner: { x: 1000, y: 44 },
  witch_clearing: { x: 1006, y: 387 },
  ridge_beacon: { x: 787, y: 72 },
  old_mill: { x: 724, y: 477 },
  bell_relay: { x: 637, y: 440 },
  slate_quarry: { x: 866, y: 417 },
  charcoal_ring: { x: 898, y: 283 },
};

export const actOneOverviewHitRadius = 41;

// These bend across the drawn valley instead of cutting straight over ridges
// and creek banks. Each key is a sorted pair of actual travel-edge endpoints.
const trailBends: Readonly<Record<string, AtlasPoint>> = {
  "orchard_gate::orchard_row": { x: 304, y: 422 },
  "briar_lane::orchard_gate": { x: 390, y: 289 },
  "briar_lane::creek_ford": { x: 452, y: 284 },
  "creek_ford::fallen_oak": { x: 594, y: 274 },
  "amulet_hollow::fallen_oak": { x: 654, y: 277 },
  "amulet_hollow::village_bellhollow": { x: 591, y: 415 },
  "forest_path::village_bellhollow": { x: 616, y: 307 },
  "amulet_hollow::forest_path": { x: 755, y: 251 },
  "bell_relay::village_bellhollow": { x: 570, y: 479 },
  "old_mill::village_bellhollow": { x: 600, y: 504 },
  "forest_path::ridge_beacon": { x: 770, y: 139 },
  "bandit_camp::forest_path": { x: 883, y: 255 },
  "forest_path::witch_clearing": { x: 890, y: 325 },
  "forest_path::wizard_tower_outer": { x: 883, y: 185 },
  "forest_path::slate_quarry": { x: 814, y: 333 },
  "charcoal_ring::forest_path": { x: 838, y: 275 },
};

export function actOneTrailBend(from: string, to: string): AtlasPoint | undefined {
  return trailBends[[from, to].sort().join("::")];
}

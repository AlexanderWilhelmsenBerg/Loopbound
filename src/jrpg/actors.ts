import type { Hero } from "./content";
import type { Facing as WalkDirection } from "./movement";
import kestrel from "../ui/art/hollow-map-actors/kestrel.webp";
import wren from "../ui/art/hollow-map-actors/wren.webp";
export { default as sentry } from "../ui/art/hollow-map-actors/sentry.webp";

type Crop = readonly [left: number, top: number, right: number, bottom: number];

// The left-facing views use the same registered footage mirrored at the feet.
export const views: Record<WalkDirection, { index: number; mirror: boolean }> = {
  south: { index: 0, mirror: false },
  southeast: { index: 1, mirror: false },
  east: { index: 2, mirror: false },
  northeast: { index: 3, mirror: false },
  north: { index: 4, mirror: false },
  northwest: { index: 3, mirror: true },
  west: { index: 2, mirror: true },
  southwest: { index: 1, mirror: true },
};

export const heroes = {
  girl: {
    id: "wren",
    url: wren,
    stand: [
      [157, 24, 307, 370],
      [538, 24, 684, 370],
      [920, 24, 1058, 371],
      [1304, 25, 1436, 370],
      [1682, 24, 1823, 367],
    ],
    step: [
      [156, 425, 308, 769],
      [534, 425, 697, 770],
      [903, 424, 1080, 757],
      [1287, 425, 1455, 770],
      [1682, 425, 1824, 769],
    ],
  },
  boy: {
    id: "kestrel",
    url: kestrel,
    stand: [
      [155, 27, 312, 368],
      [536, 27, 685, 372],
      [919, 27, 1054, 372],
      [1286, 29, 1425, 368],
      [1647, 21, 1801, 368],
    ],
    step: [
      [154, 426, 317, 767],
      [524, 427, 691, 766],
      [896, 428, 1067, 749],
      [1269, 431, 1438, 766],
      [1645, 424, 1803, 765],
    ],
  },
} satisfies Record<"boy" | "girl", { id: Lowercase<Hero>; url: string; stand: Crop[]; step: Crop[] }>;

export const sentryFrames: readonly Crop[] = [
  [146, 52, 414, 678],
  [566, 52, 811, 682],
  [977, 49, 1163, 682],
  [1354, 53, 1588, 678],
  [1759, 48, 2026, 677],
];

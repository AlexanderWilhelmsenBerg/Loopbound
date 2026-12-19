// Coordinates register a character's feet against the 1536 x 1024 field plates.
export type Point = { x: number; y: number };
export type Zone = "hollow" | "watch" | "ruins";
export type Hero = "Wren" | "Kestrel";
export type Path = { radius: number; points: [number, number][] };
export const places = {
  camp: { zone: "hollow", x: 905, y: 690, title: "Abandoned pack", verb: "Search" },
  oak: { zone: "hollow", x: 758, y: 427, title: "The hollow oak", verb: "Listen" },
  spring: { zone: "hollow", x: 1355, y: 448, title: "Cold Spring", verb: "Fill water" },
  vines: { zone: "hollow", x: 353, y: 246, title: "Thorn wall", verb: "Inspect" },
  west: { zone: "hollow", x: 82, y: 510, title: "Western trail", verb: "Go west" },
  bridge: { zone: "watch", x: 775, y: 580, title: "Rope bridge", verb: "Observe" },
  sentry: { zone: "watch", x: 232, y: 231, title: "West sentry", verb: "Approach" },
  east: { zone: "watch", x: 1456, y: 412, title: "The Hollow", verb: "Go east" },
  altar: { zone: "ruins", x: 774, y: 247, title: "Ember altar", verb: "Attune" },
  chest: { zone: "ruins", x: 1365, y: 490, title: "Cedar chest", verb: "Open" },
  south: { zone: "ruins", x: 758, y: 951, title: "The Hollow", verb: "Go south" },
} as const;
export type Place = keyof typeof places;
export const siteIds = Object.keys(places) as Place[];
export const names = { hollow: "The Hollow", watch: "Western Watch", ruins: "The Lost Court" };

export const terrain: Record<Zone, Path[]> = {
  hollow: [
    {
      radius: 36,
      points: [
        [52, 505],
        [166, 550],
        [276, 543],
        [337, 536],
        [415, 609],
        [482, 634],
        [566, 585],
        [684, 532],
        [755, 496],
        [756, 437],
      ],
    },
    {
      radius: 34,
      points: [
        [326, 549],
        [350, 453],
        [435, 383],
        [441, 354],
        [385, 318],
        [351, 273],
        [353, 252],
      ],
    },
    {
      radius: 41,
      points: [
        [747, 496],
        [850, 554],
        [955, 594],
        [1001, 638],
        [1042, 705],
        [1102, 717],
        [1213, 681],
        [1276, 655],
        [1331, 579],
        [1341, 537],
        [1315, 481],
        [1276, 456],
        [1203, 412],
        [1121, 376],
        [1120, 320],
      ],
    },
    {
      radius: 27,
      points: [
        [1276, 456],
        [1357, 444],
        [1420, 429],
      ],
    },
    {
      radius: 83,
      points: [
        [575, 639],
        [694, 609],
        [765, 590],
        [843, 621],
        [924, 661],
      ],
    },
    {
      radius: 61,
      points: [
        [543, 677],
        [624, 708],
        [770, 726],
        [895, 702],
        [1008, 672],
      ],
    },
    {
      radius: 31,
      points: [
        [472, 619],
        [532, 716],
        [627, 750],
        [710, 763],
        [771, 852],
        [874, 822],
        [977, 793],
        [1047, 725],
      ],
    },
  ],
  watch: [
    {
      radius: 36,
      points: [
        [1486, 411],
        [1384, 417],
        [1306, 452],
        [1256, 511],
        [1171, 586],
        [1113, 591],
        [1020, 578],
      ],
    },
    {
      radius: 30,
      points: [
        [1040, 578],
        [490, 578],
        [376, 593],
        [312, 577],
        [265, 520],
        [188, 456],
        [169, 415],
        [198, 362],
        [247, 326],
        [249, 267],
      ],
    },
    {
      radius: 46,
      points: [
        [161, 242],
        [236, 258],
        [314, 242],
      ],
    },
  ],
  ruins: [
    {
      radius: 40,
      points: [
        [758, 978],
        [763, 943],
        [710, 896],
        [704, 858],
        [788, 812],
        [811, 761],
        [776, 685],
      ],
    },
    {
      radius: 119,
      points: [
        [620, 558],
        [770, 565],
        [901, 554],
      ],
    },
    {
      radius: 67,
      points: [
        [775, 525],
        [776, 336],
        [774, 284],
      ],
    },
    {
      radius: 30,
      points: [
        [978, 587],
        [1105, 614],
        [1191, 603],
        [1244, 540],
        [1317, 514],
        [1368, 481],
      ],
    },
  ],
};

export const notes = {
  opening: (friend: Hero) =>
    `They took ${friend} into the trees. The fire’s still warm. Whoever packed in such a hurry left a bag behind.`,
  camp: (friend: Hero) =>
    `A scrap of ${friend}’s sleeve. Two sets of boots turn west. A bare heel cuts across them toward the spring in the east.`,
  campAgain: "The wide prints lead west past the fork. There’s a smaller trail by the eastern spring.",
  spring:
    "I fill both flasks. In the mud, a bare heel and a crooked little toe. The prints lead back toward a wall of thorns in the northwest.",
  full: "Both flasks are full. The prints lead back to the thorn wall at the northwest fork.",
  embers: "The stone has gone cold. The little blue flame is mine to call now.",
  refill: "Cold enough to make my teeth ache. Both flasks are full.",
  oak: "There’s a pulse in the hollow wood. The amulet beats in time with it. If I fall, it brings me back here with everything I’ve learned.",
  vines:
    "The thorns interlock all the way up. Something small has slipped between them. I need a better eye for tracks.",
  west: "Tracks everywhere. I need something to tie a set of boots to the kidnapping. Someone left a pack by the fire.",
  crossing:
    "A strand of cloth catches on a low thorn. The roots beneath it have been worn smooth. I duck under the vines into a clearing.",
  bridge:
    "The guard turns toward the falls every time the ropes creak. One slow step with each gust and I can get by unseen.",
  altar:
    "I trace the mark on the stone. A blue flame uncoils around my fingers. I could use it to snuff the torches at the gate.",
  chest:
    "Under a wad of dry moss I find a copper wrist guard. The metal is thin, but it’ll take the edge off a blow.",
  empty: "Nothing left but a neat bed of moss.",
  sneaked: "A gust pulls at his cloak. By the time the ropes go still, I’m through the gate.",
  cast: "A spark leaps from my palm. Both torches flare and go dark. He’s still blinking when I pass him.",
  won: "His blade skips across the stones. He holds up both hands and steps aside.",
  lost: "The blade finds a gap. My amulet beats once, hard. Then I hear the fire crackling again.",
  dusk: "The last bell sounds. Light pours through the trees and the whole forest folds back into the first minute.",
};

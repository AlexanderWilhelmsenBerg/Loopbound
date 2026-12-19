// Coordinates of the painted flames and spray in full-resolution field pixels.
export const campfire = { x: 779, y: 660 };
export const braziers = [
  { x: 115, y: 167 },
  { x: 338, y: 167 },
];

export const springFall = { x: 1399, y: 264, spray: 72 };
export const courtFalls = [
  { x: 1329, y: 320, spray: 36 },
  { x: 1240, y: 406, spray: 28 },
];

export const cascades = {
  hollow: [springFall],
  watch: [
    { x: 723, y: 322, spray: 29 },
    { x: 793, y: 745, spray: 34 },
  ],
  ruins: courtFalls,
  spring: [{ x: 1174, y: 539, spray: 138 }],
  gate: [],
};

// Horizontal travel per pixel downstream at bends in each river.
export const currentSlopes = {
  watch: [
    [0, -0.08],
    [201, -0.38],
    [294, 0.07],
    [456, -0.34],
    [666, 0.2],
    [750, -0.24],
    [936, 0.38],
    [1024, -0.05],
  ],
  ruins: [
    [180, 1.08],
    [284, 0.28],
    [373, -0.32],
    [458, 0.5],
    [579, -0.54],
    [677, 0.55],
    [728, 0.96],
    [850, -0.29],
    [915, 0.12],
  ],
};

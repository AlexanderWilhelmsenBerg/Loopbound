import { useEffect, useRef } from "react";
import { game, useGameRev } from "./gameInstance";

// ---------------------------------------------------------------------------
// Pixel-sprite protagonist (spec §11.5): a bounded library of reusable
// animation categories (frame-swap, no rigging), keyed by the active task's
// animationCategory, with discrete aging tiers keyed to total loops — the
// amulet resets the body's strength, but not, apparently, the self.
// ---------------------------------------------------------------------------

// 12x14 pixel maps. Legend: . empty, S skin, H hair, C cloak, B boots,
// A amulet, E effect (school-colored), W weapon.
type Frame = string[];

const STAND: Frame = [
  "....HHHH....",
  "...HHHHHH...",
  "...HSSSSH...",
  "...HSSSSH...",
  "....SSSS....",
  "...CCACCC...",
  "..CCCACCCC..",
  "..C.CCCC.C..",
  "..S.CCCC.S..",
  "....CCCC....",
  "....CCCC....",
  "....C..C....",
  "....B..B....",
  "...BB..BB...",
];

const BREATHE: Frame = [
  "............",
  "....HHHH....",
  "...HHHHHH...",
  "...HSSSSH...",
  "...HSSSSH...",
  "....SSSS....",
  "...CCACCC...",
  "..CCCACCCC..",
  "..S.CCCC.S..",
  "....CCCC....",
  "....CCCC....",
  "....C..C....",
  "....B..B....",
  "...BB..BB...",
];

const WALK1: Frame = [
  "....HHHH....",
  "...HHHHHH...",
  "...HSSSSH...",
  "...HSSSSH...",
  "....SSSS....",
  "...CCACCC...",
  "..CCCACCCC..",
  "..C.CCCC.C..",
  "..S.CCCC.S..",
  "....CCCC....",
  "....CCCC....",
  "...C....C...",
  "...B....B...",
  "..BB.....B..",
];

const WALK2: Frame = [
  "....HHHH....",
  "...HHHHHH...",
  "...HSSSSH...",
  "...HSSSSH...",
  "....SSSS....",
  "...CCACCC...",
  "..CCCACCCC..",
  "..C.CCCC.C..",
  "..S.CCCC.S..",
  "....CCCC....",
  "....CCCC....",
  "....CC......",
  "....BB......",
  "...B..B.....",
];

const SWING1: Frame = [
  "....HHHH....",
  "...HHHHHH...",
  "...HSSSSH...",
  "...HSSSSH...",
  "....SSSS.W..",
  "...CCACC.W..",
  "..CCCACCSW..",
  "..C.CCCC....",
  "..S.CCCC....",
  "....CCCC....",
  "....CCCC....",
  "....C..C....",
  "....B..B....",
  "...BB..BB...",
];

const SWING2: Frame = [
  "....HHHH....",
  "...HHHHHH...",
  "...HSSSSH...",
  "...HSSSSH...",
  "....SSSS....",
  "...CCACCC...",
  "..CCCACCCC..",
  "..C.CCCCSWW.",
  "..S.CCCC....",
  "....CCCC....",
  "....CCCC....",
  "....C..C....",
  "....B..B....",
  "...BB..BB...",
];

const CAST1: Frame = [
  "....HHHH....",
  "...HHHHHH...",
  "...HSSSSH...",
  "...HSSSSH...",
  "....SSSS..E.",
  "...CCACC.S..",
  "..CCCACCS...",
  "..C.CCCC....",
  "..S.CCCC....",
  "....CCCC....",
  "....CCCC....",
  "....C..C....",
  "....B..B....",
  "...BB..BB...",
];

const CAST2: Frame = [
  "....HHHH...E",
  "...HHHHHH.EE",
  "...HSSSSH..E",
  "...HSSSSH...",
  "....SSSS..E.",
  "...CCACC.S..",
  "..CCCACCS.E.",
  "..C.CCCC....",
  "..S.CCCC....",
  "....CCCC....",
  "....CCCC....",
  "....C..C....",
  "....B..B....",
  "...BB..BB...",
];

const CROUCH1: Frame = [
  "............",
  "............",
  "....HHHH....",
  "...HHHHHH...",
  "...HSSSSH...",
  "...HSSSSH...",
  "....SSSS....",
  "...CCACCC...",
  "..CCCACCCC..",
  "..S.CCCC.S..",
  "....CCCC....",
  "....CCCC....",
  "...BB..BB...",
  "............",
];

const CROUCH2: Frame = [
  "............",
  "............",
  "............",
  "....HHHH....",
  "...HHHHHH...",
  "...HSSSSH...",
  "...HSSSSH...",
  "....SSSS....",
  "...CCACCC...",
  "..CCCACCCC..",
  "..S.CCCC.S..",
  "....CCCC....",
  "...BB..BB...",
  "............",
];

const SIT1: Frame = [
  "............",
  "............",
  "....HHHH....",
  "...HHHHHH...",
  "...HSSSSH...",
  "...HSSSSH...",
  "....SSSS....",
  "...CCACCC...",
  "..CCCACCCC..",
  "..SECCCCES..",
  "...ECCCCE...",
  "....CCCC....",
  "..BB....BB..",
  "............",
];

const DEAD: Frame = [
  "............",
  "............",
  "............",
  "............",
  "............",
  "............",
  "............",
  "............",
  "............",
  "..HHH.......",
  ".HSSSCCCCCB.",
  ".HSSSCCCCCB.",
  "..HH.CCCC.B.",
  "............",
];

const VICTORY1: Frame = [
  ".S........S.",
  ".S..HHHH..S.",
  "..S.HHHH.S..",
  "...HSSSSH...",
  "...HSSSSH...",
  "....SSSS....",
  "...CCACCC...",
  "..CCCACCCC..",
  "....CCCC....",
  "....CCCC....",
  "....CCCC....",
  "....C..C....",
  "....B..B....",
  "...BB..BB...",
];

const CATEGORY_FRAMES: Record<string, Frame[]> = {
  idle: [STAND, BREATHE],
  travel_walk: [WALK1, WALK2],
  combat_melee: [SWING1, SWING2],
  spellcast_evocation: [CAST1, CAST2],
  spellcast_life: [CAST1, CAST2],
  spellcast_fusion: [CAST1, CAST2],
  spellcast_transmutation: [CAST1, CAST2],
  gather: [CROUCH1, CROUCH2],
  // Searching reads as scanning, not harvesting: crouch, then straighten up
  // and look — visibly different from the gather it precedes.
  search: [CROUCH1, STAND],
  // Exploring is covering ground rather than working it: walk, stop, look.
  explore: [WALK1, STAND],
  stealth: [CROUCH1, CROUCH2],
  study_solo: [SIT1, SIT1],
  study_lecture: [SIT1, SIT1],
  craft_magitek: [SWING2, SIT1],
  puzzle_glyphwork: [SIT1, CAST1],
  death: [DEAD],
  victory: [VICTORY1, STAND],
};

const EFFECT_COLORS: Record<string, string> = {
  spellcast_evocation: "#e2574c",
  spellcast_life: "#63c7b2",
  spellcast_fusion: "#b48ce6",
  spellcast_transmutation: "#e6a4c4",
  puzzle_glyphwork: "#5aa9e6",
  study_solo: "#8ed081",
  study_lecture: "#8ed081",
  craft_magitek: "#d69a3c",
};

/** Aging tiers (spec §11.5): hair greys, cloak fades as total loops mount. */
function agePalette(totalLoops: number, gender: "boy" | "girl") {
  const tier = totalLoops >= 100 ? 4 : totalLoops >= 50 ? 3 : totalLoops >= 20 ? 2 : totalLoops >= 8 ? 1 : 0;
  const hairBase = gender === "girl" ? ["#7a4a2b", "#6e4630", "#8a7b6a", "#b0a89a", "#e8e3f4"] : ["#4a3320", "#54402c", "#7a705f", "#a99f90", "#ddd8e8"];
  const cloaks = ["#3f6d4e", "#3f6d4e", "#46617a", "#5a5470", "#4a4258"];
  return {
    S: gender === "girl" ? "#e8b88f" : "#d9a878",
    H: hairBase[tier],
    C: cloaks[tier],
    B: "#5d4a37",
    A: "#c9a84c",
    W: "#b9c4cc",
    tier,
  };
}

function currentCategory(): string {
  const g = game();
  if (g.summary && (g.summary.cause === "death" || g.summary.cause === "doom_clock_expired")) return "death";
  if (g.summary) return "victory";
  const task = g.state.loop.activeTask;
  return task?.animationCategory ?? "idle";
}

/** The village marker reuses the game’s standing frame and aging palette. */
export function MapProtagonist({ x, y, totalLoops, gender }: {
  x: number;
  y: number;
  totalLoops: number;
  gender: "boy" | "girl";
}) {
  const palette: Record<string, string | number> = agePalette(totalLoops, gender);
  return (
    <g transform={`translate(${x} ${y})`} shapeRendering="crispEdges">
      {STAND.flatMap((row, py) => [...row].map((cell, px) => {
        const fill = palette[cell];
        return typeof fill === "string" ? <rect key={`${px}-${py}`} x={px} y={py} width="1" height="1" fill={fill} /> : null;
      }))}
    </g>
  );
}

export function Sprite() {
  useGameRev();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef(0);
  const category = currentCategory();
  const g = game();
  const gender = g.state.meta.protagonistGender ?? "boy";
  const totalLoops = g.state.meta.totalLoops;
  const reduceMotion = g.state.settings.reduceMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const frames = CATEGORY_FRAMES[category] ?? CATEGORY_FRAMES.idle;
    const palette = agePalette(totalLoops, gender);
    const effect = EFFECT_COLORS[category] ?? "#c9a84c";

    const draw = () => {
      const frame = frames[frameRef.current % frames.length];
      ctx.clearRect(0, 0, 12, 14);
      for (let y = 0; y < frame.length; y++) {
        for (let x = 0; x < frame[y].length; x++) {
          const ch = frame[y][x];
          if (ch === ".") continue;
          ctx.fillStyle = ch === "E" ? effect : ((palette as unknown as Record<string, string>)[ch] ?? "#fff");
          ctx.fillRect(x, y, 1, 1);
        }
      }
    };

    draw();
    if (reduceMotion || frames.length < 2) return;
    const interval = setInterval(() => {
      frameRef.current += 1;
      draw();
    }, 420);
    return () => clearInterval(interval);
  }, [category, totalLoops, gender, reduceMotion]);

  return (
    <div className="sprite-dock">
      <canvas ref={canvasRef} width={12} height={14} />
    </div>
  );
}

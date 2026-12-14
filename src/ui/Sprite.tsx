import { useEffect, useRef, useState } from "react";
import atlasUrl from "./art/protagonist.png";
import { game, useGameRev } from "./gameInstance";

const SIZE = 32;
const TOTAL_FRAMES = 31;
type Gender = "boy" | "girl";

const animations = {
  idle: { frames: [0, 1], ms: 420 },
  walk: { frames: [2, 3, 4, 5], ms: 180 },
  run: { frames: [6, 7, 8, 9, 10, 11], ms: 115 },
  armed: { frames: [12], ms: 0 },
  sword: { frames: [13, 14, 15, 16], ms: 145 },
  eat: { frames: [17, 18, 19, 19, 20], ms: 155 },
  cast: { frames: [21, 22, 23, 24], ms: 220 },
  bow: { frames: [25, 26, 27, 27, 28], ms: 160 },
  work: { frames: [21, 22, 24], ms: 280 },
  death: { frames: [29], ms: 0 },
  victory: { frames: [30], ms: 0 },
} as const;

type Pose = keyof typeof animations;

const colors: Record<string, string> = {
  spellcast_evocation: "#e2574c",
  spellcast_life: "#63c7b2",
  spellcast_fusion: "#b48ce6",
  spellcast_transmutation: "#e6a4c4",
  puzzle_glyphwork: "#5aa9e6",
};

function paletteRow(totalLoops: number, gender: Gender) {
  const tier = totalLoops >= 100 ? 4 : totalLoops >= 50 ? 3 : totalLoops >= 20 ? 2 : totalLoops >= 8 ? 1 : 0;
  return (gender === "girl" ? 5 : 0) + tier;
}

function currentPose(category: string): Pose {
  const g = game();
  const { loop, flags } = g.state;
  if (g.summary) {
    return g.summary.cause === "death" || g.summary.cause === "doom_clock_expired" ? "death" : "victory";
  }
  if (loop.activeTask?.kind === "action" && loop.activeTask.id.startsWith("act_taste_")) return "eat";
  if (loop.activeTask?.id === "act_identify_sema_inkcap") return "eat";
  if (category in colors) return "cast";
  if (category === "travel_walk") return loop.worldState.chase_started && !flags.wore_amulet_once ? "run" : "walk";
  if (category === "travel_run") return "run";
  if (category === "combat_ranged") return "bow";
  if (category === "train_swordsmanship" || (category === "combat_melee" && loop.worldState.has_sword)) return "sword";
  if (category === "idle") return loop.worldState.has_sword ? "armed" : "idle";
  if (category === "explore") return "walk";
  return "work";
}

/** The map uses the same equipped idle pose and palette as the character panel. */
export function MapProtagonist({ x, y, totalLoops, gender }: {
  x: number;
  y: number;
  totalLoops: number;
  gender: Gender;
}) {
  const row = paletteRow(totalLoops, gender);
  const frame = game().state.loop.worldState.has_sword ? 12 : 0;
  return (
    <svg x={x} y={y} width={SIZE} height={SIZE} viewBox={frame * SIZE + " " + row * SIZE + " 32 32"}>
      <image href={atlasUrl} width={TOTAL_FRAMES * SIZE} height={SIZE * 10} className="pixel-art" />
    </svg>
  );
}

function castEffect(ctx: CanvasRenderingContext2D, frame: number, color: string) {
  if (frame === 21) return;
  const x = frame === 22 ? 24 : 26;
  const y = frame === 22 ? 17 : frame === 23 ? 13 : 11;
  ctx.fillStyle = color;
  ctx.fillRect(x, y - 2, 1, 5);
  ctx.fillRect(x - 2, y, 5, 1);
  if (frame === 24) {
    ctx.fillRect(x + 3, y - 3, 1, 1);
    ctx.fillRect(x - 4, y + 3, 1, 1);
  }
  ctx.fillStyle = "#f3ddb4";
  ctx.fillRect(x, y, 1, 1);
}

export function Sprite() {
  useGameRev();
  const g = game();
  const { loop, meta, settings } = g.state;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [snack, setSnack] = useState<typeof g.lastManualFoodUse>(null);
  const consumed = g.lastManualFoodUse;
  const category = loop.activeTask?.animationCategory ?? "idle";
  const pose = !settings.reduceMotion && snack?.loop === loop && !g.summary ? "eat" : currentPose(category);
  const row = paletteRow(meta.totalLoops, meta.protagonistGender ?? "boy");

  useEffect(() => {
    if (consumed?.loop !== loop || settings.reduceMotion) return;
    setSnack(consumed);
    const timeout = window.setTimeout(() => setSnack(null), animations.eat.frames.length * animations.eat.ms);
    return () => window.clearTimeout(timeout);
  }, [consumed, loop, settings.reduceMotion]);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const art = new Image();
    const { frames, ms } = animations[pose];
    let tick = 0;
    let timer: number | undefined;

    function draw() {
      if (!context) return;
      const frame = frames[tick % frames.length];
      context.clearRect(0, 0, SIZE, SIZE);
      context.imageSmoothingEnabled = false;
      context.drawImage(art, frame * SIZE, row * SIZE, SIZE, SIZE, 0, 0, SIZE, SIZE);
      if (pose === "cast") castEffect(context, frame, colors[category] ?? "#8d9fbc");
    }

    art.onload = () => {
      draw();
      if (settings.reduceMotion || frames.length < 2) return;
      timer = window.setInterval(() => {
        tick++;
        draw();
      }, ms);
    };
    art.src = atlasUrl;
    return () => {
      art.onload = null;
      window.clearInterval(timer);
    };
  }, [pose, row, category, settings.reduceMotion]);

  return (
    <div className="sprite-dock">
      <canvas aria-hidden="true" ref={canvas} width={SIZE} height={SIZE} data-pose={pose} />
    </div>
  );
}

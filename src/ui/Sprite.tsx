import {
  createContext,
  useContext,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { game, useGameRev } from "./gameInstance";
import {
  clips,
  idleGestureAt,
  type Gender,
  columns,
  playerLayers,
  playerMotion,
  rows,
  size,
  sourceCell,
  wardrobe,
  type Pose,
} from "./playerAnimation";

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(notify: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}
const systemReduced = () => window.matchMedia(motionQuery).matches;

export function useReducedMotion() {
  return useSyncExternalStore(subscribeMotion, systemReduced) || game().state.settings.reduceMotion;
}

export function useFrame(pose: Pose, reduced: boolean, phase = 0) {
  const clip = clips[pose];
  const [tick, setTick] = useState({ pose, index: phase });
  useEffect(() => {
    if (reduced || clip.times.length === 1) return;
    let index = phase;
    let timer: number;
    function advance() {
      setTick({ pose, index });
      timer = window.setTimeout(advance, clip.times[index]);
      index = (index + 1) % clip.times.length;
    }
    advance();
    return () => window.clearTimeout(timer);
  }, [pose, clip, reduced, phase]);
  return clip.start + (reduced ? clip.still : tick.pose === pose ? tick.index : 0);
}

function useIdleGesture(gender: Gender, enabled: boolean) {
  const loop = game().state.loop;
  const [gesture, setGesture] = useState<Pose>();
  useEffect(() => {
    if (!enabled) {
      setGesture(undefined);
      return;
    }
    const began = performance.now();
    let timer: number;
    function transition() {
      const { gesture, delay } = idleGestureAt(gender, performance.now() - began);
      setGesture(gesture);
      timer = window.setTimeout(transition, Math.ceil(delay));
    }
    transition();
    return () => window.clearTimeout(timer);
  }, [gender, loop, enabled]);
  return enabled ? gesture : undefined;
}

function useActor() {
  useGameRev();
  const g = game();
  const { loop, flags, settings, meta } = g.state;
  const gender = meta.protagonistGender ?? "boy";
  const totalLoops = meta.totalLoops;
  const reduce = useReducedMotion();
  const [snack, setSnack] = useState<typeof g.lastManualFoodUse>(null);
  const consumed = g.lastManualFoodUse;
  // Opening World after eating must not replay the previous ration.
  const lastSeen = useRef(consumed);
  useEffect(() => {
    const fresh = lastSeen.current !== consumed;
    lastSeen.current = consumed;
    if (!fresh || consumed?.loop !== loop || reduce) {
      setSnack(null);
      return;
    }
    setSnack(consumed);
    const timeout = window.setTimeout(
      () => setSnack(null),
      clips.eat.times.reduce((sum, ms) => sum + ms, 0),
    );
    return () => window.clearTimeout(timeout);
  }, [consumed, loop, reduce]);

  const amulet = !!flags.wore_amulet_once;
  const {
    pose: base,
    weapon,
    spell,
  } = playerMotion(
    loop.activeTask,
    !!loop.worldState.has_sword,
    !!loop.worldState.chase_started && !amulet,
    g.summary?.cause,
    !reduce && snack?.loop === loop,
    settings.bladeStyle,
  );
  const gesture = useIdleGesture(
    gender,
    !!meta.protagonistGender &&
      !reduce &&
      !loop.activeTask &&
      !g.activeDialogue &&
      (base === "idle" || base === "armed"),
  );
  const pose = gesture ?? base;
  const layers = useMemo(
    () => playerLayers({ ...wardrobe(gender, totalLoops), amulet, weapon, spell }, !!gesture),
    [gender, totalLoops, amulet, weapon, spell, gesture],
  );
  return { gender, layers, pose, frame: useFrame(pose, reduce) };
}

// Keep the HUD and map on a single clock even when changing tabs mid-gesture.
const Actor = createContext<ReturnType<typeof useActor> | null>(null);
export function PlayerAnimationProvider({ children }: { children: ReactNode }) {
  const actor = useActor();
  return <Actor.Provider value={actor}>{children}</Actor.Provider>;
}
function usePlayer() {
  const actor = useContext(Actor);
  if (!actor) throw new Error("Missing PlayerAnimationProvider");
  return actor;
}

/** Map coordinates anchor the feet, even when a lunge extends past the shadow. */
export function MapProtagonist({ x, y, scale, motion }: {
  x: number; y: number; scale: number; motion?: { pose: Pose; frame: number };
}) {
  const actor = usePlayer();
  const { layers, gender } = actor;
  const { pose, frame } = motion ?? actor;
  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      data-map-character="protagonist"
      data-character-variant={gender}
      data-pose={pose}
      data-frame={frame}
      pointerEvents="none"
    >
      <ellipse cx="0" cy="-1" rx="12" ry="3" fill="#17171b" opacity=".6" />
      <svg x={-24} y={-57} width={size} height={size} overflow="hidden">
        {layers.map(({ slot, url, variant, count }) => {
          const cell = sourceCell(frame, variant);
          return (
            <image
              key={slot}
              data-player-layer={slot}
              data-variant={variant}
              href={url}
              x={-cell.x}
              y={-cell.y}
              width={columns * size}
              height={rows * size * count}
              className="pixel-art"
            />
          );
        })}
      </svg>
    </g>
  );
}

const decodedArt = new Map<string, Promise<HTMLImageElement | null>>();
function loadArt(url: string) {
  let pending = decodedArt.get(url);
  if (!pending) {
    const art = new Image();
    art.src = url;
    pending = art.decode().then(
      () => art,
      () => {
        // One unavailable accessory should not hide the rest of the actor.
        decodedArt.delete(url);
        return null;
      },
    );
    decodedArt.set(url, pending);
  }
  return pending;
}

export function Sprite() {
  const { layers, pose, frame } = usePlayer();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    let cancelled = false;
    void Promise.all(layers.map((layer) => loadArt(layer.url))).then((images) => {
      if (cancelled) return;
      context.clearRect(0, 0, size, size);
      context.imageSmoothingEnabled = false;
      layers.forEach(({ variant }, i) => {
        const { x, y } = sourceCell(frame, variant);
        const art = images[i];
        if (art) context.drawImage(art, x, y, size, size, 0, 0, size, size);
      });
    });
    return () => {
      cancelled = true;
    };
  }, [frame, layers]);

  return (
    <div className="sprite-dock">
      <canvas aria-hidden="true" ref={canvas} width={size} height={size} data-pose={pose} data-frame={frame} />
    </div>
  );
}

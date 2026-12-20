import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { places, siteIds, type Point } from "./content";
import { cost, hasWon, known, nearby, tracking, VINE_LEVEL, verb, walk, type Journey } from "./game";
import { direction, directions, distance, fromKeys, route, type Facing } from "./movement";
import { heroes, sentry, sentryFrames, views } from "./actors";
import { sprite } from "./palette";
import { drawPixels, environment, bitmap, watchScenery, whenReady, type Texture } from "./environment";
import { illuminate } from "./lighting";
import { walkingSprite, walkFrame } from "./walking";
import hollow from "./art/hollow.webp";
import watch from "./art/watch.webp";
import ruins from "./art/ruins.webp";

const plates = { hollow, watch, ruins };
const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));
function camera(p: Point, w: number, h: number) {
  const height = Math.min(610, Math.max(332, (635 * h) / w));
  const width = (height * w) / h;
  return {
    x: clamp(p.x - width / 2, 1536 - width),
    y: clamp(p.y - height * 0.55, 1024 - height),
    width,
    height,
  };
}
type Frame = readonly [number, number, number, number];
function drawActor(
  ctx: CanvasRenderingContext2D,
  img: Texture,
  frame: Frame,
  point: Point,
  height: number,
  mirror = false,
  gait?: HTMLCanvasElement,
) {
  const body = gait
    ? sprite(gait, [0, 0, gait.width, gait.height], Math.round(height * 0.54))
    : sprite(img, frame, Math.round(height / 2));
  ctx.save();
  ctx.translate(Math.round(point.x / 2) * 2, Math.round(point.y / 2) * 2);
  if (mirror) ctx.scale(-1, 1);
  ctx.fillStyle = "#1b122288";
  ctx.beginPath();
  ctx.ellipse(0, -1, height * 0.21, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.imageSmoothingEnabled = false;
  const wide = Math.round(body.width * 1.11);
  ctx.drawImage(
    body,
    -Math.round(wide / 2) * 2,
    -body.height * 2 + (gait ? 2 : 0),
    wide * 2,
    body.height * 2,
  );
  ctx.restore();
}

// The tracks point under the thorn wall only once the two clues make sense.
function drawTracks(ctx: CanvasRenderingContext2D) {
  const trail = [
    [353, 490],
    [347, 465],
    [356, 445],
    [378, 430],
    [392, 413],
    [421, 398],
    [428, 378],
    [443, 363],
    [423, 346],
    [414, 329],
    [390, 322],
    [382, 305],
    [363, 298],
    [355, 275],
    [346, 257],
    [360, 239],
    [358, 222],
    [373, 206],
  ];
  ctx.save();
  ctx.shadowColor = "#60ffdd";
  ctx.shadowBlur = 6;
  for (const [x, y] of trail) {
    ctx.fillStyle = "#184149";
    ctx.fillRect(x - 1, y - 1, 7, 8);
    ctx.fillStyle = "#cbfff5";
    ctx.fillRect(x, y, 5, 5);
    ctx.fillRect(x + 1, y + 7, 3, 3);
  }
  ctx.restore();
}

function useScreen() {
  const measure = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [size, setSize] = useState(measure);
  useEffect(() => {
    const resize = () => setSize(measure());
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  return size;
}

// Preserve the title painting's cover crop. Only render its visible
// portion and let the field reuse the same decoded Hollow and worker.
export function TitleLandscape({ reduce }: { reduce: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { w, h } = useScreen();
  const scale = Math.max(w / 1536, h / 1024);
  const width = Math.round(w / scale),
    height = Math.round(h / scale);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const view = {
      x: Math.round((1536 - width) * 0.5),
      y: Math.round((1024 - height) * 0.48),
      width,
      height,
    };
    const bg = bitmap(hollow);
    const paint = () => {
      if (!bg.source || (!reduce && document.hidden)) return;
      const t = performance.now() / 1000;
      drawPixels(canvas, view, 3, (ctx) => {
        environment(ctx, bg, "hollow", view, reduce ? null : t);
        if (!reduce) illuminate(ctx, "hollow", view, t);
      });
    };
    const cancel = whenReady([bg], paint);
    const stop = watchScenery(paint, !reduce);
    return () => {
      stop();
      cancel();
    };
  }, [width, height, reduce]);
  return <canvas ref={ref} width={width} height={height} className="title-landscape" aria-hidden="true" />;
}

const walkKeys = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyS", "KeyA", "KeyD"]);
export function Field({
  state,
  enabled,
  moving,
  paused,
  update,
  action,
  reduce,
}: {
  state: Journey;
  enabled: boolean;
  moving: boolean;
  paused: boolean;
  update: (s: Journey) => void;
  action: () => void;
  reduce: boolean;
}) {
  const { zone, position, facing } = state;
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(state);
  const held = useRef(new Set<string>());
  const pad = useRef<Facing | undefined>(undefined);
  const routeRef = useRef<Point[]>([]);
  const [target, setTarget] = useState<Point>();
  const [stride, setStride] = useState(-1);
  const [stick, setStick] = useState<Point>();
  const { w, h } = useScreen();
  const view = camera(position, w, h);
  const current = nearby(state);
  const showGuard = zone === "watch" && !hasWon(state);
  const seeTracks = zone === "hollow" && tracking(state) >= VINE_LEVEL;
  const hero = heroes[state.hero === "Wren" ? "girl" : "boy"];
  const scale = Math.min(2, window.devicePixelRatio || 1);

  useLayoutEffect(() => {
    latest.current = state;
  }, [state]);
  useLayoutEffect(() => {
    const node = canvas.current!;
    const bg = bitmap(plates[zone]),
      body = bitmap(hero.url),
      guard = showGuard ? bitmap(sentry) : null;
    const paint = () => {
      const actor = body.source,
        enemy = guard?.source;
      if (!bg.source || !actor || (guard && !enemy)) return;
      drawPixels(node, view, 2, (ctx) => {
        const t = performance.now() / 1000;
        environment(ctx, bg, zone, view, moving ? t : null);
        if (seeTracks) drawTracks(ctx);
        if (enemy) drawActor(ctx, enemy, sentryFrames[1], places.sentry, 87);
        const { index, mirror } = views[facing];
        const gait = stride >= 0 && !reduce ? walkingSprite(hero, actor, index, stride) : undefined;
        drawActor(ctx, actor, hero.stand[index], position, 73, mirror, gait);
        if (moving) illuminate(ctx, zone, view, t);
      });
    };
    const all = [bg, body, ...(guard ? [guard] : [])];
    const cancel = whenReady(all, paint);
    // Movement already repaints every frame. Idle scenery never updates a save.
    const stop = !moving || (!paused && stride < 0) ? watchScenery(paint, moving) : undefined;
    return () => {
      stop?.();
      cancel();
    };
  }, [
    moving,
    paused,
    showGuard,
    seeTracks,
    hero,
    position,
    facing,
    stride,
    reduce,
    zone,
    view.x,
    view.y,
    view.width,
    view.height,
    scale,
  ]);

  useEffect(() => {
    const keys = held.current;
    let pressed: Facing | undefined;
    const reset = () => {
      pressed = undefined;
      keys.clear();
      pad.current = undefined;
      routeRef.current = [];
      setStick(undefined);
      setTarget(undefined);
      setStride(-1);
    };
    reset();
    if (!enabled) return;
    function keydown(e: KeyboardEvent) {
      if (!walkKeys.has(e.code) || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      keys.add(e.code);
      if (!e.repeat) pressed = fromKeys(keys);
      routeRef.current = [];
      setTarget(undefined);
    }
    function keyup(e: KeyboardEvent) {
      keys.delete(e.code);
    }
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    let raf: number,
      last = performance.now(),
      travel = 0;
    function tick(now: number) {
      const amount = Math.min(9, (now - last) * 0.186);
      last = now;
      const path = routeRef.current,
        s = latest.current;
      const aim = pad.current ?? fromKeys(keys) ?? pressed ?? path[0];
      pressed = undefined;
      if (aim && amount > 0) {
        const next = walk(s, aim, amount);
        if (typeof aim !== "string" && (distance(next.position, aim) < 0.1 || next === s)) {
          if (next === s) path.length = 0;
          else path.shift();
          if (!path.length) setTarget(undefined);
        }
        const moved = distance(next.position, s.position);
        travel += moved;
        setStride(moved > 0 ? walkFrame(travel) : -1);
        if (next !== s) {
          latest.current = next;
          update(next);
        }
      } else if (travel) {
        setStride(-1);
        travel = 0;
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [enabled, update, zone]);

  function go(to: Point, approach = false) {
    if (!enabled) return;
    const path = route(zone, position, to);
    if (approach) {
      const stop = path.findIndex((p) => distance(p, to) < 56);
      if (stop >= 0) {
        path.length = stop + 1;
        const a = path[stop - 1] ?? position,
          b = path[stop];
        const remaining = Math.min(distance(a, b), Math.max(0, 48 - distance(b, to)));
        const f = remaining / (distance(a, b) || 1);
        path[stop] = { x: b.x + (a.x - b.x) * f, y: b.y + (a.y - b.y) * f };
      }
    }
    routeRef.current = path;
    setTarget(path[path.length - 1]);
  }
  function steer(e: PointerEvent<HTMLDivElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2,
      y = e.clientY - rect.top - rect.height / 2;
    const r = Math.hypot(x, y),
      f = Math.min(1, (rect.width * 0.29) / (r || 1));
    setStick({ x: x * f, y: y * f });
    pad.current = r < 8 ? undefined : direction(x, y);
  }
  const startPad = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    routeRef.current = [];
    setTarget(undefined);
    steer(e);
    if (pad.current) {
      const next = walk(latest.current, pad.current, 5);
      latest.current = next;
      update(next);
    }
  };
  const release = () => {
    pad.current = undefined;
    setStick(undefined);
  };
  const project = (p: Point) => ({
    left: ((p.x - view.x) * w) / view.width,
    top: ((p.y - view.y) * h) / view.height,
  });
  return (
    <>
      <canvas
        ref={canvas}
        width={Math.round(w * scale)}
        height={Math.round(h * scale)}
        data-field={zone}
        data-facing={facing}
        data-stride={stride}
        aria-label="Walk by tapping the trail, using the stick, or pressing WASD or arrow keys"
        onPointerDown={(e) =>
          go({
            x: view.x + (e.clientX / w) * view.width,
            y: view.y + (e.clientY / h) * view.height,
          })
        }
      />
      <div className="shade" />
      {enabled && (
        <>
          {target && <i className="destination" style={project(target)} />}
          {siteIds.map((id) => {
            const p = places[id];
            if (p.zone !== zone || distance(position, p) > 420) return null;
            const xy = project(p);
            const lift = ((id === "sentry" || distance(position, p) < 42 ? 100 : 38) * h) / view.height;
            if (xy.left < 0 || xy.left > w || xy.top < 0 || xy.top > h + lift) return null;
            const active = id === current;
            return (
              <button
                key={id}
                className={`marker ${active ? "near" : ""} ${known(state, id) ? "visited" : ""}`}
                style={{ left: xy.left, top: Math.max(62, xy.top - lift) }}
                aria-label={`${active ? verb(state, id) : "Walk to"} · ${p.title}`}
                onClick={() => (active ? action() : go(p, true))}
              >
                <span />
              </button>
            );
          })}
          <div
            className="stick"
            role="group"
            aria-label="Movement stick"
            onPointerDown={startPad}
            onPointerMove={steer}
            onLostPointerCapture={release}
            onPointerCancel={release}
            onPointerUp={release}
          >
            {directions.map((d, i) => (
              <i key={d} data-lit={pad.current === d} style={{ transform: `rotate(${i * 45}deg)` }} />
            ))}
            <span
              style={{
                transform: `translate(${stick?.x ?? 0}px,${stick?.y ?? 0}px)`,
              }}
            />
          </div>
          <button
            className="act"
            onClick={action}
            aria-label={current ? verb(state, current) : "Look around"}
          >
            <b>
              {current ? verb(state, current) : "Look"}
              {current && cost(state, current) > 0 && <small> · {cost(state, current)}m</small>}
            </b>
            <span>A</span>
          </button>
          {current && (
            <div className="place" role="status">
              {places[current].title}
            </div>
          )}
        </>
      )}
    </>
  );
}

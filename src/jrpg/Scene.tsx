import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { environment, bitmap, fps } from "./environment";
import { illuminate } from "./lighting";
import { HollowSceneActors } from "./HollowSceneActors";
import type { Cue, Scene as Location } from "./game";
import type { Hero } from "./content";
import watch from "../ui/art/hollow-scenes/western-watch.webp";
import spring from "../ui/art/hollow-scenes/cold-spring.webp";

// Match the actor SVG's 384 × 216 crop and preserveAspectRatio="xMidYMid slice".
const stageView = { x: 0, y: 128, width: 1536, height: 864 };
function Scenery({ atSpring, reduce }: { atSpring: boolean; reduce: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    ctx.setTransform(0.5, 0, 0, 0.5, 0, -stageView.y / 2);
    const bg = bitmap(atSpring ? spring : watch);
    const paint = () => {
      if (bg.naturalWidth && (reduce || !document.hidden)) {
        const t = performance.now() / 1000;
        const name = atSpring ? "spring" : "gate";
        environment(ctx, bg, name, stageView, reduce ? null : t);
        if (!reduce) illuminate(ctx, name, stageView, t);
      }
    };
    if (!bg.complete) bg.addEventListener("load", paint);
    paint();
    const timer = reduce ? undefined : window.setInterval(paint, 1000 / fps);
    return () => {
      window.clearInterval(timer);
      bg.removeEventListener("load", paint);
    };
  }, [atSpring, reduce]);
  return (
    <canvas
      ref={ref}
      className="scenery"
      width={stageView.width / 2}
      height={stageView.height / 2}
      aria-hidden="true"
    />
  );
}

export const duration = (cue: Cue) => (cue === "stealth" ? 1850 : cue === "gather" ? 1400 : 1020);
export function Scene({
  hero,
  scene,
  cue,
  reduce,
}: {
  hero: Hero;
  scene: Location;
  cue: Cue;
  reduce: boolean;
}) {
  const [progress, set] = useState(0);
  const atSpring = scene === "spring";
  useEffect(() => {
    if (reduce || cue === "ready") return;
    const start = performance.now();
    let raf: number;
    function tick(now: number) {
      const t = Math.min(1, (now - start) / duration(cue));
      set(t);
      if (t < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cue, reduce]);
  const swing = reduce ? 4 : Math.floor(progress * 10);
  return (
    <div className="stage" data-scene={scene} data-cue={cue}>
      <Scenery atSpring={atSpring} reduce={reduce} />
      <svg
        viewBox="0 32 384 216"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <HollowSceneActors
          atSpring={atSpring}
          gender={hero === "Wren" ? "girl" : "boy"}
          cue={cue}
          reducedMotion={reduce}
          progress={progress}
          swing={swing}
        />
        {cue === "combat_melee" && (swing === 4 || swing === 5) && (
          <path fill="#fff2ad" d="M211 132h7v-7h4v7h8v4h-8v8h-4v-8h-7z M230 123h4v4h-4z M205 141h4v4h-4z" />
        )}
        {cue === "guard" && (
          <path
            fill="#7dffea"
            opacity=".75"
            d="M120 124l22 -5 22 5v22l-22 19-22-19zm5 5v15l17 14 17-14v-15l-17-4z"
          />
        )}
        {cue === "spellcast_evocation" && (
          <g className="spell">
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                transform={`translate(${147 + 19 * i} ${123 + 9 * Math.sin(i + progress * 13)})`}
                fill="#92fdf8"
                d="M0 -10L3 -3 10 0 3 3 0 10 -3 3 -10 0 -3 -3Z"
              />
            ))}
          </g>
        )}
        {atSpring && !reduce && (
          <>
            <path className="flask-drop" d="M209 160h1v2h1v1h-3v-1h1Z" fill="#cbffff" />
            <g className="flask-wake" fill="none" stroke="#d1ffff" strokeWidth=".8">
              <ellipse cx="211" cy="176" rx="10" ry="2.5" strokeDasharray="17 5 4 3" />
              <ellipse cx="211" cy="176" rx="6" ry="1.5" strokeDasharray="6 2 11 5" />
            </g>
          </>
        )}
      </svg>
      <div className="shade" />
    </div>
  );
}

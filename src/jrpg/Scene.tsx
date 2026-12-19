import { useEffect, useState } from "react";
import { HollowSceneActors } from "./HollowSceneActors";
import type { Cue, Scene as Location } from "./game";
import type { Hero } from "./content";
import watch from "../ui/art/hollow-scenes/western-watch.webp";
import spring from "../ui/art/hollow-scenes/cold-spring.webp";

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
      <svg
        viewBox="0 32 384 216"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <image href={atSpring ? spring : watch} width="384" height="256" />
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
        {atSpring && (
          <path
            className="ripples"
            fill="#cbfffe"
            d="M205 163h2v3h-2z M208 169h2v2h-2z M201 174h14v2h-14z M215 176h7v2h-7z M194 176h7v2h-7z M198 181h20v2h-20z"
          />
        )}
      </svg>
      <div className="shade" />
    </div>
  );
}

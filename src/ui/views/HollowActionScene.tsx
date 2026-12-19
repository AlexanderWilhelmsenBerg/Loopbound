import { useEffect, useId, useRef } from "react";
import { preload } from "react-dom";
import type { ActiveTask, LoopState } from "../../model/types";
import { fmtLoopTime } from "../../engine/num";
import westernWatch from "../art/hollow-scenes/western-watch.webp";
import coldSpring from "../art/hollow-scenes/cold-spring.webp";
import { CastFigure } from "../CastSprite";
import { game } from "../gameInstance";
import { MapLighting, mapLighting } from "../maps/MapLighting";
import { MapProtagonist, useFrame, useReducedMotion } from "../Sprite";
import "./hollowActionScene.css";

export const WEST_SENTRY = "act_fight_bandit_sentry";
export const FILL_WATER = "act_fill_water_at_hollow_spring";

export function useHollowSceneArt(inHollow: boolean) {
  useEffect(() => {
    if (!inHollow) return;
    // A short, mastered action can finish before an illustration fetched on demand.
    preload(westernWatch, { as: "image" });
    preload(coldSpring, { as: "image" });
  }, [inHollow]);
}

type HollowScene = {
  location: "watch" | "spring";
  task: ActiveTask | null;
};

export function hollowSceneFor(loop: LoopState, sentryOpen: boolean): HollowScene | null {
  if (loop.currentRegionId !== "amulet_hollow" || loop.ended) return null;
  const task = loop.activeTask?.kind === "action" ? loop.activeTask : null;
  // A forced encounter takes priority over any gathering it interrupted.
  if (sentryOpen || task?.id === WEST_SENTRY) {
    return { location: "watch", task: task?.id === WEST_SENTRY ? task : null };
  }
  return task?.id === FILL_WATER ? { location: "spring", task } : null;
}

const cues: Record<string, string> = {
  combat_melee: "Crossing blades",
  stealth: "Slipping past the sentry",
  spellcast_evocation: "Weaving Evocation",
  gather: "Filling water",
};

export function HollowActionScene({ scene, onBack }: {
  scene: HollowScene;
  onBack?: () => void;
}) {
  const { location, task } = scene;
  const g = game();
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const dialogueOpen = g.activeDialogue !== null;
  const reducedMotion = useReducedMotion();
  const atSpring = location === "spring";
  const cue = task?.animationCategory ?? "ready";
  const sneaking = cue === "stealth";
  const sneakFrame = useFrame("walk", reducedMotion || !sneaking);
  const progress = task && task.totalLoopSec > 0
    ? Math.max(0, Math.min(1, 1 - task.remainingLoopSec / task.totalLoopSec))
    : 0;
  const sneakDistance = Math.round(196 * (reducedMotion ? 0.28 : progress));
  const light = mapLighting(g.state.flags.wore_amulet_once ? g.state.loop.inLoopClockSec : 0);

  useEffect(() => {
    if (dialogueOpen || !heading.current) return;
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView({ block: "start" });
  }, [location, dialogueOpen]);

  return (
    <section className="hollow-action-scene" aria-labelledby={headingId}
      data-hollow-scene={location} data-scene-cue={cue} data-reduced-motion={reducedMotion}>
      <header className="hollow-scene-header">
        <h2 ref={heading} id={headingId} tabIndex={-1}>{atSpring ? "Cold Spring" : "The Western Watch"}</h2>
        {onBack && <button type="button" className="small" onClick={onBack}>Back to Hollow</button>}
      </header>
      <svg viewBox="0 29 384 216" preserveAspectRatio="xMidYMid slice" aria-hidden="true" shapeRendering="crispEdges"
        className="hollow-scene-stage">
        <image href={atSpring ? coldSpring : westernWatch} width="384" height="256" />
        {!atSpring && (
          <g transform={sneaking ? "translate(275 165) scale(1.68)" : "translate(273 175) scale(-1.68 1.68)"}
            data-scene-actor="sentry">
            <g className="hollow-scene-sentry"><CastFigure actor="sentry" /></g>
          </g>
        )}
        <g className="hollow-scene-hero" data-scene-actor="protagonist">
          <MapProtagonist x={atSpring ? 169 : 108 + (sneaking ? sneakDistance : 0)}
            y={atSpring ? 171 : sneaking ? 193 : 175} scale={1.67}
            motion={sneaking ? { pose: "walk", frame: sneakFrame } : undefined} />
          {atSpring && (
            <g transform="translate(199 143)">
              <path fill="#183c44" d="M2 0h5v4h2v7h-9v-7h2z" />
              <path fill="#bff7ec" d="M3 1h3v4h1v4h-5v-4h1z" />
            </g>
          )}
        </g>
        <MapLighting light={light} lights={[]} width={384} height={256} />
        {cue === "combat_melee" && (
          <path className="hollow-scene-impact" fill="currentColor"
            d="M179 140h7v-7h4v7h8v4h-8v8h-4v-8h-7z M198 131h4v4h-4z M173 149h4v4h-4z" />
        )}
        {cue === "spellcast_evocation" && (
          <path className="hollow-scene-evocation" fill="currentColor"
            d="M150 142h6v-5h11v-5h16v-5h26v-4h29v5h-22v5h-22v5h-15v5h-14v5h-15z M227 138h5v5h-5z M245 128h5v5h-5z" />
        )}
        {atSpring && (
          <path className="hollow-scene-ripples" fill="currentColor"
            d="M201 174h14v2h-14z M215 176h7v2h-7z M194 176h7v2h-7z M198 181h20v2h-20z M222 180h9v2h-9z" />
        )}
      </svg>
      <div className="hollow-scene-status">
        <strong role="status">{task ? cues[cue] ?? g.template(task.label) : "Choose an approach"}</strong>
        {task && <span>{fmtLoopTime(Math.ceil(task.remainingLoopSec))} left</span>}
      </div>
    </section>
  );
}

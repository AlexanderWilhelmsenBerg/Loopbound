import { useEffect, useId, useRef } from "react";
import { preload } from "react-dom";
import type { ActiveTask, LoopState } from "../../model/types";
import { fmtLoopTime } from "../../engine/num";
import westernWatch from "../art/hollow-scenes/western-watch.webp";
import coldSpring from "../art/hollow-scenes/cold-spring.webp";
import { game } from "../gameInstance";
import { MapLighting, mapLighting } from "../maps/MapLighting";
import { clips, type Gender } from "../playerAnimation";
import { useFrame, useReducedMotion } from "../Sprite";
import { HollowSceneActors, preloadHollowActors } from "./HollowSceneActors";
import "./hollowActionScene.css";

export const WEST_SENTRY = "act_fight_bandit_sentry";
export const FILL_WATER = "act_fill_water_at_hollow_spring";

export function useHollowSceneArt(inHollow: boolean, gender: Gender) {
  useEffect(() => {
    if (!inHollow) return;
    // A short, mastered action can finish before an illustration fetched on demand.
    preload(westernWatch, { as: "image" });
    preload(coldSpring, { as: "image" });
    preloadHollowActors(gender);
  }, [inHollow, gender]);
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
  const activeActionId = task?.id;
  const reducedMotion = useReducedMotion();
  const atSpring = location === "spring";
  const cue = task?.animationCategory ?? "ready";
  const swing = useFrame("sword", reducedMotion || cue !== "combat_melee") - clips.sword.start;
  const progress = task && task.totalLoopSec > 0
    ? Math.max(0, Math.min(1, 1 - task.remainingLoopSec / task.totalLoopSec))
    : 0;
  const light = mapLighting(g.state.flags.wore_amulet_once ? g.state.loop.inLoopClockSec : 0);

  useEffect(() => {
    if (dialogueOpen || !heading.current) return;
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView({ block: "start" });
  }, [location, dialogueOpen, activeActionId]);

  return (
    <section className="hollow-action-scene" aria-labelledby={headingId}
      data-hollow-scene={location} data-scene-cue={cue} data-reduced-motion={reducedMotion}>
      <header className="hollow-scene-header">
        <h2 ref={heading} id={headingId} tabIndex={-1}>{atSpring ? "Cold Spring" : "The Western Watch"}</h2>
        {onBack && <button type="button" className="small" onClick={onBack}>Back to Hollow</button>}
      </header>
      <svg viewBox={atSpring ? "16 49 352 198" : "0 29 384 216"}
        preserveAspectRatio="xMidYMid slice" aria-hidden="true" shapeRendering="crispEdges"
        className="hollow-scene-stage">
        <image href={atSpring ? coldSpring : westernWatch} width="384" height="256" />
        <HollowSceneActors atSpring={atSpring} cue={cue} progress={progress}
          reducedMotion={reducedMotion} swing={swing} />
        <MapLighting light={light} lights={[]} width={384} height={256} />
        {cue === "combat_melee" && (swing === 4 || swing === 5) && (
          <path className="hollow-scene-impact" fill="currentColor"
            d="M211 132h7v-7h4v7h8v4h-8v8h-4v-8h-7z M230 123h4v4h-4z M205 141h4v4h-4z" />
        )}
        {cue === "spellcast_evocation" && (
          <path className="hollow-scene-evocation" fill="currentColor"
            d="M132 115h5v-3h5v3h5v5h-5v3h-5v-3h-5z M151 121h12v-3h20v-2h29v-2h27v5h-21v2h-29v3h-20v3h-18z M227 129h5v5h-5z M245 119h5v5h-5z" />
        )}
        {atSpring && (
          <path className="hollow-scene-ripples" fill="currentColor"
            d="M205 163h2v3h-2z M208 169h2v2h-2z M201 174h14v2h-14z M215 176h7v2h-7z M194 176h7v2h-7z M198 181h20v2h-20z M222 180h9v2h-9z" />
        )}
      </svg>
      <div className="hollow-scene-status">
        <strong role="status">{task ? cues[cue] ?? g.template(task.label) : "Choose an approach"}</strong>
        {task && <span>{fmtLoopTime(Math.ceil(task.remainingLoopSec))} left</span>}
      </div>
    </section>
  );
}

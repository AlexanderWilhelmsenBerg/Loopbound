import { resolveActionSemantics } from "../../model/content";
import { game } from "../gameInstance";
import { CastPortrait } from "../CastSprite";
import { locationRoutine, routineActor } from "../locationRoutine";

export function LocationRoutine() {
  const g = game();
  const { activeTask, worldState } = g.state.loop;
  const action = activeTask?.kind === "action" ? g.content.actions[activeTask.id] : undefined;
  const method = action?.methods.find((entry) => entry.id === activeTask?.methodId);

  // A forced encounter, combat, and the prologue pursuit should keep the
  // player's attention on the real danger and their choices, not local colour.
  const forced = g.forcedAction();
  if (forced?.id === "act_fight_bandit_sentry" && !worldState.sentry_down && !g.state.loop.ended) {
    return <CastPortrait actor="sentry" />;
  }
  if (forced || (action && resolveActionSemantics(action, method).category === "Combat")) return null;
  if (!g.state.flags.wore_amulet_once && worldState.chase_started) return null;

  const line = locationRoutine(g.state);
  const actor = routineActor(g.state);
  if (!line) return <CastPortrait actor={actor} />;
  return <p className="dim location-routine"><CastPortrait actor={actor} />{line}</p>;
}

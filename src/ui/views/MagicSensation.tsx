import { magicInstabilityCue } from "../../engine/magicInstability";
import { game } from "../gameInstance";

const SENSATION = {
  steady: "Quiet. Nothing keeps pulling after you let go.",
  strained: "A small, persistent pull behind the teeth. The last working hasn't settled.",
  critical: "The pull won't let go. Another working could turn it back through you.",
} as const;

/** A remembered bodily sensation, never a resource counter or exact margin. */
export function MagicSensation() {
  const g = game();
  if (g.state.loop.ended || g.forcedAction()) return null;
  const sense = magicInstabilityCue(g.state);
  if (!sense) return null;
  const localWorking = g.visibleActions().some(action => action.methods.some(method =>
    g.methodDiscovered(method) && method.grants?.some(grant => grant.type === "magicInstability")));
  if (!localWorking && sense === "steady") return null;
  return <p className="hint magic-sensation" aria-live="polite"><strong>Magic Sense:</strong> {SENSATION[sense]}</p>;
}
